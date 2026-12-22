import { classRepository } from "../repositories/class.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { JwtUserPayload } from "../types/auth.types.js";

/** Quan hệ của người đang đăng nhập với MỘT lớp cụ thể (khác với role toàn hệ thống). */
export type ClassRelation = "ADMIN" | "ASSISTANT" | "STUDENT";

export class ClassAccessService {
  /** Các lớp người dùng được thấy; `undefined` nghĩa là không giới hạn (quản trị viên). */
  async visibleClassIds(user: JwtUserPayload): Promise<number[] | undefined> {
    if (user.role === "AD") return undefined;
    const student = await studentRepository.findByMatk(user.matk);
    if (!student) return [];
    const [enrolled, assisting] = await Promise.all([
      classRepository.findIdsByStudent(student.masv),
      classRepository.findIdsByAssistant(student.masv),
    ]);
    return [...new Set([...enrolled, ...assisting])];
  }

  async relationTo(user: JwtUserPayload, malh: number): Promise<ClassRelation | null> {
    if (user.role === "AD") return "ADMIN";
    const student = await studentRepository.findByMatk(user.matk);
    if (!student) return null;
    if ((await classRepository.findIdsByAssistant(student.masv)).includes(malh)) return "ASSISTANT";
    return (await classRepository.findIdsByStudent(student.masv)).includes(malh) ? "STUDENT" : null;
  }
}

/** Ai được xem danh sách sinh viên và trợ giảng (họ tên, email) của lớp mình có quan hệ. */
export function canViewRoster(relation: ClassRelation): boolean {
  return relation === "ADMIN" || relation === "ASSISTANT";
}

export const classAccessService = new ClassAccessService();
