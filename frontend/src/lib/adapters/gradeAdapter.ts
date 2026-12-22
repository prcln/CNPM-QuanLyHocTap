import type { GradeRecord } from '@/types/student'
import { toGradeRecord, DEFAULT_PROCESS_WEIGHT } from '../score.utils'

/** Một dòng của GET /students/me/grades: cột của bảng `diem` kèm kết quả do server tính. */
export interface ApiGradeRaw {
  madiem?: number
  masv?: number
  malh?: number
  mahp?: string
  tenHocPhan?: string
  tinChi?: number | null
  hocKy?: string
  trongsoQt?: number | string | null
  diemQt?: number | string | null
  diemCk?: number | string | null
  diemHpSo?: number | null
  diemHp4?: number | null
  diemChu?: string
  createdAt?: string
  updatedAt?: string
  // Tên cột dạng snake_case (cùng quy ước với các adapter khác)
  ma_lh?: number
  ma_hp?: string
  ten_hp?: string
  so_tin_chi?: number
  hoc_ky?: string
  trongso_qt?: number | string | null
  diem_qt?: number | string | null
  diem_ck?: number | string | null
  created_at?: string
  updated_at?: string
}

const toNumber = (value: number | string | null | undefined) =>
  value === null || value === undefined || value === '' ? null : Number(value)

export const adaptGradeRawToViewModel = (raw: ApiGradeRaw): GradeRecord => {
  const malh = String(raw.malh ?? raw.ma_lh ?? raw.mahp ?? raw.ma_hp ?? '')
  const computed = toGradeRecord({
    // Mỗi sinh viên có một dòng điểm cho mỗi lớp; API cập nhật điểm theo malh
    id: malh,
    classId: malh,
    courseName: raw.tenHocPhan ?? raw.ten_hp,
    courseCode: raw.mahp ?? raw.ma_hp,
    credits: raw.tinChi ?? raw.so_tin_chi ?? undefined,
    semester: raw.hocKy ?? raw.hoc_ky,
    diemQt: toNumber(raw.diemQt ?? raw.diem_qt),
    diemCk: toNumber(raw.diemCk ?? raw.diem_ck),
    trongSoQt: toNumber(raw.trongsoQt ?? raw.trongso_qt) ?? DEFAULT_PROCESS_WEIGHT,
    createdAt: raw.createdAt ?? raw.created_at,
    updatedAt: raw.updatedAt ?? raw.updated_at,
  })
  // Server là nguồn chuẩn; chỉ tự tính khi phản hồi không kèm điểm chữ
  if (raw.diemChu === undefined) return computed
  return {
    ...computed,
    overallScore: raw.diemHpSo ?? null,
    gpaScore: raw.diemHp4 ?? null,
    letterGrade: raw.diemChu,
  }
}

export const adaptGradesListResponse = (response: unknown): GradeRecord[] => {
  const body = response as { data?: unknown; items?: unknown } | null | undefined
  const list = Array.isArray(response) ? response : (body?.data ?? body?.items)
  return Array.isArray(list) ? (list as ApiGradeRaw[]).map(adaptGradeRawToViewModel) : []
}
