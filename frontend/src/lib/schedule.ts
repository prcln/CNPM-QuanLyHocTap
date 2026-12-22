/**
 * Logic thuần cho thời khóa biểu. Ngày luôn là chuỗi YYYY-MM-DD theo giờ Việt Nam,
 * nên máy ở múi giờ khác cũng không lệch ngày học.
 */
export interface ScheduleSession {
  malichhoc: number
  malh: number
  /** 2 = Thứ Hai ... 7 = Thứ Bảy, 8 = Chủ Nhật */
  ngayTrongTuan: number
  tietBatDau: number
  tietKetThuc: number
  gioBatDau: string
  gioKetThuc: string
  diaDiem: string
  phongHoc: string | null
  /** Rỗng = mọi tuần */
  tuanHoc: number[]
  malop: string
  mahp: string
  tenHocPhan: string
  loai: string | null
  hocKy: string
}

/** Một buổi học gửi lên máy chủ */
export interface SessionInput {
  ngayTrongTuan: number
  tietBatDau: number
  tietKetThuc: number
  diaDiem: string
  phongHoc: string
  tuanHoc: number[]
}

/** Một dòng đang nhập trong form: tuần học còn ở dạng chữ "1-8, 10" */
export interface SessionDraft extends Omit<SessionInput, 'tuanHoc'> {
  key: number
  tuan: string
}

export interface Semester {
  hocKy: string
  /** Thứ Hai của tuần 1 */
  ngayBatDau: string
  soTuan: number
}

const vietnamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const todayInVietnam = (now = new Date()): string => vietnamDate.format(now)

const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

export const addDays = (iso: string, days: number): string =>
  new Date(toUtc(iso) + days * 86_400_000).toISOString().slice(0, 10)

export const dayOfIso = (iso: string): number => {
  const day = new Date(toUtc(iso)).getUTCDay()
  return day === 0 ? 8 : day + 1
}

/** Tuần thứ mấy của học kỳ; null nếu ngày nằm ngoài học kỳ. */
export const weekOf = (semester: Semester, iso: string): number | null => {
  const week = Math.floor((toUtc(iso) - toUtc(semester.ngayBatDau)) / (7 * 86_400_000)) + 1
  return week >= 1 && week <= semester.soTuan ? week : null
}

export const runsOn = (
  slot: { ngayTrongTuan: number; tuanHoc: number[] },
  semester: Semester | undefined,
  iso: string
): boolean => {
  if (!semester || slot.ngayTrongTuan !== dayOfIso(iso)) return false
  const week = weekOf(semester, iso)
  return week !== null && (slot.tuanHoc.length === 0 || slot.tuanHoc.includes(week))
}

export const sessionsOn = (sessions: ScheduleSession[], semesters: Semester[], iso: string): ScheduleSession[] =>
  sessions
    .filter((s) => runsOn(s, semesters.find((k) => k.hocKy === s.hocKy), iso))
    .sort((a, b) => a.tietBatDau - b.tietBatDau)

export const dayName = (day: number): string => (day === 8 ? 'Chủ Nhật' : `Thứ ${day}`)

export const placeLabel = (s: { phongHoc: string | null; diaDiem: string }): string =>
  s.phongHoc || `${s.diaDiem} (chưa xếp phòng)`

const CLASS_TYPES: Record<string, string> = {
  LT: 'Lý thuyết',
  BT: 'Bài tập',
  'LT+BT': 'Lý thuyết + Bài tập',
  TN: 'Thí nghiệm',
  TH: 'Thực hành',
  DA: 'Đồ án',
}

export const classTypeLabel = (loai: string | null): string => (loai ? (CLASS_TYPES[loai] ?? loai) : '')

/** [1,2,3,5] → "1-3, 5" */
export const formatWeeks = (weeks: number[]): string => {
  if (weeks.length === 0) return 'Mọi tuần'
  const ranges: [number, number][] = []
  for (const week of [...weeks].sort((a, b) => a - b)) {
    const last = ranges[ranges.length - 1]
    if (last && week === last[1] + 1) last[1] = week
    else ranges.push([week, week])
  }
  return ranges.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(', ')
}

/** "1-3, 5" → [1,2,3,5]; chuỗi rỗng = mọi tuần; null nếu sai cú pháp. */
export const parseWeeks = (text: string): number[] | null => {
  const weeks = new Set<number>()
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const match = /^(\d{1,2})(?:\s*-\s*(\d{1,2}))?$/.exec(part)
    if (!match) return null
    const from = Number(match[1])
    const to = Number(match[2] ?? match[1])
    if (from < 1 || to < from || to > 30) return null
    for (let w = from; w <= to; w++) weeks.add(w)
  }
  return [...weeks].sort((a, b) => a - b)
}

export const toSessionDrafts = (sessions: SessionInput[]): SessionDraft[] =>
  sessions.map(({ tuanHoc, ...s }, key) => ({ ...s, key, tuan: tuanHoc.length ? formatWeeks(tuanHoc) : '' }))

/** Trả về các buổi học hợp lệ, hoặc câu báo lỗi đầu tiên. */
export const parseSessionDrafts = (drafts: SessionDraft[]): SessionInput[] | string => {
  const sessions: SessionInput[] = []
  for (const [index, draft] of drafts.entries()) {
    const tuanHoc = parseWeeks(draft.tuan)
    if (!tuanHoc) return `Buổi ${index + 1}: tuần học viết dạng "1-8, 10", từ 1 đến 30`
    if (draft.tietKetThuc < draft.tietBatDau) return `Buổi ${index + 1}: tiết kết thúc không được trước tiết bắt đầu`
    sessions.push({
      ngayTrongTuan: draft.ngayTrongTuan,
      tietBatDau: draft.tietBatDau,
      tietKetThuc: draft.tietKetThuc,
      diaDiem: draft.diaDiem.trim(),
      phongHoc: draft.phongHoc.trim(),
      tuanHoc,
    })
  }
  return sessions
}
