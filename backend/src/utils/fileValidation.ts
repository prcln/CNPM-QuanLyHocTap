import path from "path";
import { AppError } from "./response.utils.js";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const startsWith = (bytes: number[]) => (data: Buffer) => bytes.every((b, i) => data[i] === b);
const isZip = startsWith([0x50, 0x4b, 0x03, 0x04]);
const isOle = startsWith([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // doc/xls/ppt cũ
const isOoxml = (folder: string) => (data: Buffer) =>
  isZip(data) && data.includes("[Content_Types].xml") && data.includes(folder);
const isText = (data: Buffer) => {
  if (data.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(data);
    return true;
  } catch {
    return false;
  }
};

const OFFICE = "application/vnd.openxmlformats-officedocument";

// MIME do máy chủ quyết định theo bảng này, không tin Content-Type của client
const ALLOWED: Record<string, { mime: string; matches: (data: Buffer) => boolean }> = {
  ".pdf": { mime: "application/pdf", matches: startsWith([0x25, 0x50, 0x44, 0x46]) },
  ".docx": { mime: `${OFFICE}.wordprocessingml.document`, matches: isOoxml("word/") },
  ".xlsx": { mime: `${OFFICE}.spreadsheetml.sheet`, matches: isOoxml("xl/") },
  ".pptx": { mime: `${OFFICE}.presentationml.presentation`, matches: isOoxml("ppt/") },
  ".doc": { mime: "application/msword", matches: isOle },
  ".xls": { mime: "application/vnd.ms-excel", matches: isOle },
  ".ppt": { mime: "application/vnd.ms-powerpoint", matches: isOle },
  ".png": { mime: "image/png", matches: startsWith([0x89, 0x50, 0x4e, 0x47]) },
  ".jpg": { mime: "image/jpeg", matches: startsWith([0xff, 0xd8, 0xff]) },
  ".jpeg": { mime: "image/jpeg", matches: startsWith([0xff, 0xd8, 0xff]) },
  ".txt": { mime: "text/plain; charset=utf-8", matches: isText },
  ".md": { mime: "text/markdown; charset=utf-8", matches: isText },
};

export function validateFile(rawName: unknown, data: unknown) {
  const fileName = String(rawName ?? "")
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f"]/g, "")
    .trim();
  if (!fileName || fileName.length > 255) throw new AppError("Tên file không hợp lệ", 400);

  const rule = ALLOWED[path.extname(fileName).toLowerCase()];
  if (!rule) throw new AppError(`Chỉ chấp nhận: ${Object.keys(ALLOWED).join(", ")}`, 415);

  if (!Buffer.isBuffer(data) || data.length === 0) throw new AppError("File rỗng hoặc thiếu nội dung", 400);
  if (data.length > MAX_FILE_BYTES) throw new AppError("File vượt quá 10 MB", 413);
  if (!rule.matches(data)) throw new AppError("Nội dung file không khớp với phần mở rộng", 415);

  return { fileName, mime: rule.mime, data };
}
