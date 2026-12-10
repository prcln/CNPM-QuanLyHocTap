import type { Assignment, AssignmentPriority, AssignmentStatus } from '@/types/student'

export interface ApiAssignmentRaw {
  id?: number | string
  mabt?: number | string
  ma_bt?: number | string
  course_id?: string
  classId?: string
  malh?: number | string
  ma_lh?: number | string
  class_code?: string
  classCode?: string
  malop?: string | null
  mahp?: string | null
  tenHocPhan?: string | null
  title?: string
  tieu_de?: string
  ten_bt?: string
  tenBt?: string
  description?: string
  noi_dung?: string
  noiDung?: string
  mo_ta?: string
  moTa?: string
  loai?: string
  due_date?: string | null
  dueDate?: string | null
  deadline?: string | Date | null
  han_nop?: string | Date | null
  ngay_nop?: string | Date | null
  timezone?: string
  priority?: string
  muc_do_uu_tien?: string
  status?: string
  trang_thai?: string
  estimated_hours?: number
  estimatedHours?: number
  so_gio_du_kien?: number
  isOverdue?: boolean
  isUrgent?: boolean
  canEdit?: boolean
  nguoiTao?: number | null
  created_at?: string
  createdAt?: string
}

export const normalizeAssignmentStatus = (raw: unknown): AssignmentStatus => {
  const str = String(raw || '').toLowerCase()
  if (str.includes('comp') || str.includes('hoan_thanh') || str.includes('da_nop') || str === 'done') {
    return 'completed'
  }
  if (str.includes('prog') || str.includes('dang_lam') || str.includes('doing')) {
    return 'in_progress'
  }
  return 'pending'
}

export const normalizeAssignmentPriority = (raw: unknown): AssignmentPriority => {
  const str = String(raw || '').toLowerCase()
  if (str.includes('high') || str.includes('cao') || str === 'gap') {
    return 'high'
  }
  if (str.includes('low') || str.includes('thap')) {
    return 'low'
  }
  return 'medium'
}

export const adaptAssignmentRawToViewModel = (raw: ApiAssignmentRaw): Assignment => {
  const id = String(raw.mabt ?? raw.ma_bt ?? raw.id ?? '')
  const classId = String(raw.malh ?? raw.ma_lh ?? raw.classId ?? raw.classCode ?? raw.class_code ?? '')
  const title = raw.title || raw.tieu_de || raw.ten_bt || raw.tenBt || raw.loai || 'Bài tập không tên'
  const description = raw.description ?? raw.noiDung ?? raw.noi_dung ?? raw.moTa ?? raw.mo_ta ?? ''

  let dueDate = ''
  const rawDue = raw.deadline ?? raw.dueDate ?? raw.due_date ?? raw.han_nop ?? raw.ngay_nop
  if (rawDue) {
    dueDate = rawDue instanceof Date ? rawDue.toISOString() : String(rawDue)
  }

  const priority = normalizeAssignmentPriority(raw.priority || raw.muc_do_uu_tien)
  const status = normalizeAssignmentStatus(raw.status || raw.trang_thai)
  const estimatedHours = Number(raw.estimatedHours ?? raw.so_gio_du_kien ?? raw.estimated_hours ?? 3)
  const createdAt = raw.createdAt || raw.created_at || new Date().toISOString()

  return {
    id,
    classId,
    courseCode: raw.mahp ?? null,
    courseName: raw.tenHocPhan ?? null,
    classCode: raw.malop ?? raw.classCode ?? raw.class_code ?? null,
    title,
    description,
    dueDate,
    timezone: raw.timezone,
    priority,
    status,
    estimatedHours,
    isOverdue: raw.isOverdue,
    isUrgent: raw.isUrgent,
    canEdit: raw.canEdit ?? true,
    nguoiTao: raw.nguoiTao ?? null,
    createdAt,
  }
}

export const adaptAssignmentsListResponse = (response: unknown): Assignment[] => {
  if (!response) return []

  let rawList: ApiAssignmentRaw[] = []

  if (Array.isArray(response)) {
    rawList = response
  } else if (typeof response === 'object' && response !== null) {
    const obj = response as Record<string, unknown>
    if (Array.isArray(obj.items)) {
      rawList = obj.items as ApiAssignmentRaw[]
    } else if (Array.isArray(obj.data)) {
      rawList = obj.data as ApiAssignmentRaw[]
    }
  }

  return rawList.map(adaptAssignmentRawToViewModel)
}

export const adaptViewModelToAssignmentPayload = (
  data: Partial<Assignment> & { timezone?: string },
): Record<string, unknown> => {
  const malh = data.classId !== undefined ? Number(data.classId) : undefined
  return {
    ...(malh !== undefined && Number.isInteger(malh) && malh > 0 ? { malh, classId: String(malh) } : {}),
    ...(data.title !== undefined ? { title: data.title, tieu_de: data.title, loai: data.title } : {}),
    ...(data.description !== undefined ? { description: data.description, noi_dung: data.description } : {}),
    ...(data.dueDate !== undefined ? { deadline: data.dueDate, dueDate: data.dueDate } : {}),
    ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
    ...(data.priority !== undefined ? { priority: data.priority, muc_do_uu_tien: data.priority } : {}),
    ...(data.status !== undefined ? { status: data.status, trang_thai: data.status } : {}),
    ...(data.estimatedHours !== undefined
      ? { estimatedHours: data.estimatedHours, so_gio_du_kien: data.estimatedHours }
      : {}),
  }
}
