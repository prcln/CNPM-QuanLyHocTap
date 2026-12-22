// Đọc hoạt động từ cổng CTSV ĐHBK Hà Nội (port từ dự án ctsv-parser).
// Chỉ gọi các API ĐỌC; không bao giờ đăng ký hoạt động thay người dùng.
import { findRule } from "../utils/drl.utils.js";
import type { ActivityCategory, ActivityEvent } from "../data/demoActivities.js";

const BASE_URL = "https://ctsv.hust.edu.vn/api-t/Activity";

export interface CtsvCredentials {
  username: string;
  authorization: string;
  studentToken?: string;
  accessToken?: string;
}

/** Các trường dùng tới trong phản hồi của CTSV. `UAStatus` (trạng thái cá nhân) cố ý bỏ qua. */
export interface CtsvActivity {
  AId: number;
  AName: string;
  AType?: string | null;
  ADesc?: string | null;
  StartTime: string; // "YYYY-MM-DD HH:mm:ss", giờ Việt Nam
  FinishTime?: string | null;
  Deadline?: string | null;
  APlace?: string | null;
  GName?: string | null;
  CriteriaLst?: { CId: number }[] | null;
}

const ENTITIES: Record<string, string> = {
  nbsp: " ", ensp: " ", amp: "&", lt: "<", gt: ">", quot: '"', shy: "",
  ndash: "–", mdash: "—", hellip: "…", bull: "•", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  reg: "®", ge: "≥", rarr: "→", eth: "ð",
};
const ACCENTS: Record<string, string> = { grave: "\u0300", acute: "\u0301", circ: "\u0302", tilde: "\u0303" };

function decodeEntity(match: string, name: string): string {
  if (name[0] === "#") {
    const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  }
  const accented = /^([A-Za-z])(grave|acute|circ|tilde)$/.exec(name);
  if (accented) return (accented[1] + ACCENTS[accented[2]]).normalize("NFC");
  return ENTITIES[name] ?? match;
}

/** Mô tả của CTSV là HTML dán từ Word: chuyển về văn bản thuần để giao diện không phải render HTML lạ. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, "")
    .replace(/[\r\n]+/g, " ")
    .replace(/<\/(p|div|li|tr|h[1-6])>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#?\w+);/g, decodeEntity)
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function categorize(type: string): ActivityCategory {
  const t = type.toLowerCase();
  if (/nghề|nghiệp|việc làm|tuyển dụng/.test(t)) return "career";
  if (/thể thao|thể dục|văn nghệ|văn hóa|văn hoá/.test(t)) return "sports_arts";
  if (/tình nguyện|hiến máu|nhân ái|thiện nguyện/.test(t)) return "volunteer";
  if (/học thuật|nghiên cứu|nckh|chuyên môn|học tập/.test(t)) return "academic";
  return "community";
}

/** "07:00 - 15:00" nếu trong ngày, "08/09 00:00 - 27/12 23:59" nếu kéo dài nhiều ngày. */
function timeRange(start: string, finish: string): string {
  const time = (s: string) => s.slice(11, 16);
  const day = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
  return start.slice(0, 10) === finish.slice(0, 10)
    ? `${time(start)} - ${time(finish)}`
    : `${day(start)} ${time(start)} - ${day(finish)} ${time(finish)}`;
}

export const ctsvActivityId = (aid: number) => `ctsv-${aid}`;

export function toActivityEvent(raw: CtsvActivity): ActivityEvent {
  const type = (raw.AType ?? "").trim();
  return {
    id: ctsvActivityId(raw.AId),
    title: raw.AName.trim().slice(0, 255),
    organizer: (raw.GName?.trim() || "CTSV ĐHBK Hà Nội").slice(0, 255),
    category: categorize(type),
    // Mã ngoài khung tiêu chí hiện hành (khung cũ) bị bỏ: không đoán tiêu chí tương đương
    criterionIds: [...new Set((raw.CriteriaLst ?? []).map((c) => c.CId).filter((id) => findRule(id)))],
    date: raw.StartTime.slice(0, 10),
    time: timeRange(raw.StartTime, raw.FinishTime || raw.StartTime),
    location: (raw.APlace?.trim() || "Đang cập nhật").slice(0, 255),
    registeredCount: 0,
    description: htmlToText(raw.ADesc ?? ""),
    tags: type ? [type] : [],
  };
}

/** Còn hiện hành: chưa kết thúc hoặc chưa hết hạn. `now` cùng định dạng với CTSV (giờ Việt Nam). */
export function isCurrent(raw: Pick<CtsvActivity, "FinishTime" | "Deadline">, now: string): boolean {
  return [raw.FinishTime, raw.Deadline].some((end) => !!end && end >= now);
}

async function post(path: string, body: object, auth: CtsvCredentials): Promise<any> {
  const cookies = [
    `UserName=${auth.username}`,
    auth.studentToken && `x-student-portal-token=${auth.studentToken}`,
    auth.accessToken && `x-access-token=${auth.accessToken}`,
  ].filter(Boolean);
  const res = await fetch(`${BASE_URL}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json;charset=UTF-8",
      Accept: "application/json",
      Authorization: auth.authorization,
      Cookie: cookies.join("; "),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`CTSV ${path}: HTTP ${res.status}`);
  const data = (await res.json()) as any;
  // CTSV trả 200 kể cả khi phiên hết hạn, lỗi nằm trong RespCode
  if (data.RespCode && data.RespCode !== 0) {
    throw new Error(`CTSV ${path}: ${data.RespText ?? "lỗi"} (RespCode ${data.RespCode})`);
  }
  return data;
}

/** `count` hoạt động có ngày bắt đầu mới nhất, kể cả đã kết thúc. */
export function mostRecent<T extends Pick<CtsvActivity, "StartTime">>(list: T[], count: number): T[] {
  return [...list].sort((a, b) => b.StartTime.localeCompare(a.StartTime)).slice(0, count);
}

/** Lấy mọi trang danh sách, rồi tải chi tiết (mới có tiêu chí) cho các hoạt động được `select` chọn. */
export async function fetchActivities(
  auth: CtsvCredentials,
  select: (published: CtsvActivity[]) => CtsvActivity[]
): Promise<CtsvActivity[]> {
  const published = new Map<number, CtsvActivity>();
  let pages = 1;
  for (let page = 1; page <= pages; page++) {
    const data = await post(
      "GetPublishActivity",
      { Signature: "sample string 4", NumberRow: 100, PageNumber: page, UserName: auth.username },
      auth
    );
    pages = Math.min(data.NumberPage ?? 1, 50);
    for (const a of data.Activities ?? []) published.set(a.AId, a);
  }

  const details: CtsvActivity[] = [];
  // Tuần tự để không dồn tải lên máy chủ của trường
  for (const { AId } of select([...published.values()])) {
    const data = await post("GetActivityById", { AId, UserName: auth.username }, auth);
    const detail = data.Activities?.[0];
    if (!detail) throw new Error(`CTSV không trả chi tiết hoạt động ${AId}`);
    details.push(detail);
  }
  return details;
}
