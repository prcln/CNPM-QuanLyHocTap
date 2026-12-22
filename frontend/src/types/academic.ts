/**
 * Hình dạng dữ liệu API trả về cho học phần và lớp học.
 * `mahp` = học phần (môn trong chương trình); `malh` = một lớp cụ thể của học phần đó trong một học kỳ.
 */
export interface ApiClassDto {
  malh: number
  mahp: string
  malop: string
  hocKy: string
  loai?: string | null
  trongsoQt?: string | null
  malhLt?: number | null
  tenHocPhan?: string | null
  tinChi?: number | null
  /** Có sinh viên khác trong lớp / học phần: thông tin chung chỉ xem */
  lopDungChung?: boolean
  hocPhanDungChung?: boolean
}

export interface ApiClassScheduleDto {
  malh: number
  ngayTrongTuan: number
  tietBatDau: number
  tietKetThuc: number
  diaDiem?: string | null
  phongHoc?: string | null
  gioBatDau?: string
  gioKetThuc?: string
  tuanHoc?: number[]
}
