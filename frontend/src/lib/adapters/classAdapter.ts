import type { ApiClassDto, ApiClassScheduleDto } from '@/types/academic'
import type { Course } from '@/types/student'
import { adaptScheduleRawToViewModel } from './scheduleAdapter'
import { getColorTagByCode } from './courseAdapter'

/** Một lớp (kèm buổi học đầu tiên, nếu đã xếp lịch) thành thẻ môn học trên giao diện. */
export const adaptClassDto = (dto: ApiClassDto, schedules: ApiClassScheduleDto[] = []): Course => {
  const slot = schedules.find((s) => s.malh === dto.malh)
  const code = dto.mahp.trim()

  return {
    id: String(dto.malh),
    malh: dto.malh,
    mahp: code,
    classCode: dto.malop,
    code,
    name: dto.tenHocPhan || code,
    instructor: dto.giangVien?.join(', ') || 'Chưa phân công',
    credits: dto.tinChi ?? 0,
    semester: dto.hocKy,
    status: 'active',
    classType: dto.loai || undefined,
    colorTag: getColorTagByCode(code),
    schedule: slot
      ? adaptScheduleRawToViewModel({
          thu: slot.ngayTrongTuan,
          tiet_bat_dau: slot.tietBatDau,
          tiet_ket_thuc: slot.tietKetThuc,
          phong_hoc: slot.phongHoc?.trim() || slot.diaDiem?.trim() || undefined,
        })
      : { dayOfWeek: 'Monday', timeSlot: 'Chưa xếp lịch', room: 'Chưa xếp phòng' },
    createdAt: '',
    updatedAt: '',
  }
}
