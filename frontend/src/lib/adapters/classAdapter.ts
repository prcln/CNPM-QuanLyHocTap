import type { ApiClassDto, ApiClassScheduleDto } from '@/types/academic'
import type { Course } from '@/types/student'
import { adaptScheduleRawToViewModel } from './scheduleAdapter'
import { getColorTagByCode } from './courseAdapter'

/** Một lớp (kèm buổi học đầu tiên, nếu đã xếp lịch) thành thẻ môn học trên giao diện. */
export const adaptClassDto = (dto: ApiClassDto, schedules: ApiClassScheduleDto[] = []): Course => {
  const mine = schedules.filter((s) => s.malh === dto.malh)
  const sessions = mine.map((s) =>
      adaptScheduleRawToViewModel({
        thu: s.ngayTrongTuan,
        startTime: s.gioBatDau,
        endTime: s.gioKetThuc,
        tiet_bat_dau: s.tietBatDau,
        tiet_ket_thuc: s.tietKetThuc,
        phong_hoc: s.phongHoc?.trim() || s.diaDiem?.trim() || undefined,
      })
    )
  const code = dto.mahp.trim()

  return {
    id: String(dto.malh),
    malh: dto.malh,
    mahp: code,
    classCode: dto.malop,
    code,
    name: dto.tenHocPhan || code,
    credits: dto.tinChi ?? 0,
    semester: dto.hocKy,
    trongSoQt: dto.trongsoQt == null ? undefined : Number(dto.trongsoQt),
    status: 'active',
    classType: dto.loai || undefined,
    colorTag: getColorTagByCode(code),
    schedule: sessions[0] ?? { dayOfWeek: 'Monday', timeSlot: 'Chưa xếp lịch', room: 'Chưa xếp phòng' },
    sessions,
    lichHoc: mine.map((s) => ({
      ngayTrongTuan: s.ngayTrongTuan,
      tietBatDau: s.tietBatDau,
      tietKetThuc: s.tietKetThuc,
      diaDiem: s.diaDiem?.trim() ?? '',
      phongHoc: s.phongHoc?.trim() ?? '',
      tuanHoc: s.tuanHoc ?? [],
    })),
    createdAt: '',
    updatedAt: '',
  }
}
