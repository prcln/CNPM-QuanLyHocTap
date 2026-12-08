/**
 * Kho tạm dùng chung khi không có CSDL. Trước đây mỗi repository giữ một bản
 * sv_lh/gv_lh riêng nên đăng ký lớp ở nơi này không hiện ở nơi khác.
 */
export interface ClassData {
  malh: number;
  mahp: string;
  malop: string;
  hocKy: string;
  hocKyPhu?: string | null;
  malhLt?: number | null;
  loai?: string | null;
  trongsoQt: string;
  hinhthucGiangday?: string | null;
  deletedAt?: Date | null;
  deletedBy?: number | null;
  tenHocPhan?: string;
  tinChi?: number | null;
  giangVien?: string[];
}

const seedClass = (malh: number, mahp: string, malop: string, tenHocPhan: string, trongsoQt = "0.40"): ClassData => ({
  malh, mahp, malop, tenHocPhan, trongsoQt,
  hocKy: "20261", loai: "LT+BT", hinhthucGiangday: "Offline", tinChi: 3,
});

export const academicMemory = {
  classes: [
    seedClass(1, "IT3040", "145678", "Kỹ thuật phần mềm"),
    seedClass(2, "IT3080", "145679", "Mạng máy tính"),
    seedClass(3, "IT3100", "145680", "Cơ sở dữ liệu", "0.30"),
    seedClass(4, "IT4015", "145681", "Kiến trúc hệ thống phần mềm"),
  ] as ClassData[],
  svLh: [
    { malh: 1, masv: 20210001 },
    { malh: 1, masv: 20210002 },
    { malh: 2, masv: 20210001 },
    { malh: 3, masv: 20210001 },
    { malh: 4, masv: 20210002 },
  ],
  gvLh: [
    { malh: 1, magv: 82 },
    { malh: 2, magv: 82 },
    { malh: 4, magv: 82 },
  ],
  ta: [{ malh: 3, masv: 20210002 }],
};
