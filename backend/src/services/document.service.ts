import { randomUUID } from "crypto";
import { getDocumentStore, DocumentMeta, DocumentRecord } from "../repositories/document.repository.js";
import { classAccessService } from "./classAccess.service.js";
import { getFileStorage } from "../storage/fileStorage.js";
import { validateFile } from "../utils/fileValidation.js";
import { AppError } from "../utils/response.utils.js";
import { JwtUserPayload } from "../types/auth.types.js";

const MAX_LINK_LENGTH = 2048;

/** Chỉ nhận http/https để tránh lưu javascript: hay data: rồi bị mở trên giao diện. */
function cleanUrl(raw: unknown): string {
  const text = String(raw ?? "").trim();
  if (!text || text.length > MAX_LINK_LENGTH) throw new AppError("Liên kết phải từ 1 đến 2048 ký tự", 400);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new AppError("Liên kết không hợp lệ", 400);
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new AppError("Chỉ chấp nhận liên kết http/https, không kèm tên đăng nhập", 400);
  }
  return url.toString();
}

/** Không trả storageKey ra ngoài */
function toDto({ matk: _owner, versions, ...doc }: DocumentRecord) {
  const history = versions.map(({ storageKey: _key, ...v }) => v);
  return { ...doc, latest: history[0], versions: history };
}

export class DocumentService {
  /** matm: undefined = mọi thư mục, null = chưa phân loại */
  async list(user: JwtUserPayload, filters: { search?: string; malh?: number; matm?: number | null }) {
    const docs = await (await getDocumentStore()).list(user.matk);
    const keyword = filters.search?.trim().toLowerCase();
    return docs
      .filter((d) => !filters.malh || d.malh === filters.malh)
      .filter((d) => filters.matm === undefined || d.matm === filters.matm)
      .filter(
        (d) =>
          !keyword ||
          [d.ten, d.moTa, d.versions[0]?.tenFile ?? "", d.lienKet ?? ""].some((v) => v.toLowerCase().includes(keyword))
      )
      .map(toDto);
  }

  async get(user: JwtUserPayload, matl: number) {
    return toDto(await this.requireOwned(user, matl));
  }

  async create(user: JwtUserPayload, input: Record<string, unknown>, fileName: unknown, data: unknown) {
    const file = validateFile(fileName, data);
    const meta = await this.cleanMeta(user, {
      ten: input.ten || file.fileName.replace(/\.[^.]+$/, ""),
      moTa: input.moTa ?? "",
      malh: input.malh ?? null,
      matm: input.matm ?? null,
    });
    const store = await getDocumentStore();
    const matl = await this.storeFile(user, file, (version) => store.create(user.matk, meta as DocumentMeta, version));
    return this.get(user, matl);
  }

  /** Tài liệu dạng liên kết: lưu URL, không có tệp và không có phiên bản. */
  async createLink(user: JwtUserPayload, input: Record<string, unknown>) {
    const lienKet = cleanUrl(input.lienKet);
    const meta = await this.cleanMeta(user, {
      ten: input.ten || new URL(lienKet).hostname,
      moTa: input.moTa ?? "",
      malh: input.malh ?? null,
      matm: input.matm ?? null,
    });
    const matl = await (await getDocumentStore()).createLink(user.matk, { ...(meta as DocumentMeta), lienKet });
    return this.get(user, matl);
  }

  async addVersion(user: JwtUserPayload, matl: number, fileName: unknown, data: unknown) {
    const doc = await this.requireOwned(user, matl);
    if (doc.lienKet) throw new AppError("Tài liệu dạng liên kết không có phiên bản tệp", 400);
    const file = validateFile(fileName, data);
    const store = await getDocumentStore();
    await this.storeFile(user, file, (version) => store.addVersion(matl, doc.versions[0].soPhienBan + 1, version));
    return this.get(user, matl);
  }

  /** Chỉ đổi những trường được gửi lên; file và lịch sử phiên bản giữ nguyên. */
  async update(user: JwtUserPayload, matl: number, input: Record<string, unknown>) {
    const doc = await this.requireOwned(user, matl);
    const meta = await this.cleanMeta(user, input);
    if (input.lienKet !== undefined) {
      if (!doc.lienKet) throw new AppError("Chỉ tài liệu dạng liên kết mới đổi được URL", 400);
      meta.lienKet = cleanUrl(input.lienKet);
    }
    if (Object.keys(meta).length === 0) throw new AppError("Không có thông tin cần cập nhật", 400);
    await (await getDocumentStore()).update(matl, meta);
    return this.get(user, matl);
  }

  async remove(user: JwtUserPayload, matl: number) {
    await this.requireOwned(user, matl);
    await (await getDocumentStore()).softDelete(matl);
  }

  async download(user: JwtUserPayload, matl: number, soPhienBan?: number) {
    const doc = await this.requireOwned(user, matl);
    if (doc.lienKet) throw new AppError("Tài liệu dạng liên kết không có tệp để tải xuống", 400);
    const version = soPhienBan ? doc.versions.find((v) => v.soPhienBan === soPhienBan) : doc.versions[0];
    if (!version) throw new AppError("Không tìm thấy phiên bản này", 404);
    return { version, data: await getFileStorage().get(version.storageKey) };
  }

  /** Tài liệu của người khác trả 404 như không tồn tại, để không dò được mã. */
  private async requireOwned(user: JwtUserPayload, matl: number): Promise<DocumentRecord> {
    const [doc] = Number.isInteger(matl) && matl > 0 ? await (await getDocumentStore()).list(user.matk, matl) : [];
    if (!doc) throw new AppError("Không tìm thấy tài liệu", 404);
    return doc;
  }

  private async cleanMeta(user: JwtUserPayload, input: Record<string, unknown>): Promise<Partial<DocumentMeta>> {
    const meta: Partial<DocumentMeta> = {};
    if (input.ten !== undefined) {
      const ten = String(input.ten).trim();
      if (!ten || ten.length > 255) throw new AppError("Tên tài liệu phải từ 1 đến 255 ký tự", 400);
      meta.ten = ten;
    }
    if (input.moTa !== undefined) {
      const moTa = String(input.moTa).trim();
      if (moTa.length > 2000) throw new AppError("Mô tả tối đa 2000 ký tự", 400);
      meta.moTa = moTa;
    }
    if (input.malh !== undefined) {
      if (input.malh === null || input.malh === "") {
        meta.malh = null;
      } else {
        const malh = Number(input.malh);
        const visible = await classAccessService.visibleClassIds(user);
        if (!Number.isInteger(malh) || (visible && !visible.includes(malh))) {
          throw new AppError("Bạn chỉ có thể gắn tài liệu với lớp của mình", 400);
        }
        meta.malh = malh;
      }
    }
    if (input.matm !== undefined) {
      meta.matm =
        input.matm === null || input.matm === "" ? null : (await this.requireFolder(user, Number(input.matm))).matm;
    }
    return meta;
  }

  async listFolders(user: JwtUserPayload) {
    const store = await getDocumentStore();
    const [folders, docs] = await Promise.all([store.listFolders(user.matk), store.list(user.matk)]);
    return folders.map((f) => ({ ...f, soTaiLieu: docs.filter((d) => d.matm === f.matm).length }));
  }

  async createFolder(user: JwtUserPayload, rawName: unknown) {
    const ten = await this.cleanFolderName(user, rawName);
    return (await getDocumentStore()).createFolder(user.matk, ten);
  }

  async renameFolder(user: JwtUserPayload, matm: number, rawName: unknown) {
    await this.requireFolder(user, matm);
    const ten = await this.cleanFolderName(user, rawName, matm);
    await (await getDocumentStore()).renameFolder(matm, ten);
    return { matm, ten };
  }

  async removeFolder(user: JwtUserPayload, matm: number) {
    await this.requireFolder(user, matm);
    await (await getDocumentStore()).deleteFolder(matm);
  }

  private async requireFolder(user: JwtUserPayload, matm: number) {
    const folders = await (await getDocumentStore()).listFolders(user.matk);
    const folder = folders.find((f) => f.matm === matm);
    if (!folder) throw new AppError("Không tìm thấy thư mục", 404);
    return folder;
  }

  private async cleanFolderName(user: JwtUserPayload, rawName: unknown, ignoreMatm?: number) {
    const ten = String(rawName ?? "").trim();
    if (!ten || ten.length > 100) throw new AppError("Tên thư mục phải từ 1 đến 100 ký tự", 400);
    const folders = await (await getDocumentStore()).listFolders(user.matk);
    if (folders.some((f) => f.matm !== ignoreMatm && f.ten.toLowerCase() === ten.toLowerCase())) {
      throw new AppError("Bạn đã có thư mục trùng tên", 409);
    }
    return ten;
  }

  /** Ghi file trước, metadata sau; metadata lỗi thì dọn file để không thành rác. */
  private async storeFile<T>(
    user: JwtUserPayload,
    file: ReturnType<typeof validateFile>,
    saveMeta: (version: { tenFile: string; mime: string; kichThuoc: number; storageKey: string }) => Promise<T>
  ): Promise<T> {
    const storage = getFileStorage();
    const storageKey = `${user.matk}/${randomUUID()}`;
    await storage.put(storageKey, file.data, file.mime);
    try {
      return await saveMeta({ tenFile: file.fileName, mime: file.mime, kichThuoc: file.data.length, storageKey });
    } catch (error) {
      await storage.remove(storageKey).catch(() => undefined);
      throw error;
    }
  }
}

export const documentService = new DocumentService();
