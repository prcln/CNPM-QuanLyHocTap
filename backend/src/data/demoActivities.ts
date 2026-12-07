export type ActivityCategory = "academic" | "volunteer" | "career" | "sports_arts" | "community";
export type Participation = "registered" | "attended";

export interface ActivityEvent {
  id: string;
  title: string;
  organizer: string;
  category: ActivityCategory;
  criterionIds: number[];
  date: string;
  time: string;
  location: string;
  maxParticipants?: number;
  registeredCount: number;
  description: string;
  imageUrl?: string;
  tags?: string[];
}

// Dữ liệu mẫu: dùng cho bộ nhớ dự phòng và cho `db:seed`
export const DEMO_ACTIVITIES: ActivityEvent[] = [
  {
    id: "act-1",
    title: "Ngày hội Việc làm & Thực tập Công nghệ HUST Job Fair 2026",
    organizer: "Ban Công tác Sinh viên & Đoàn Thanh niên HUST",
    category: "career",
    criterionIds: [123],
    date: "2026-09-25",
    time: "08:00 - 16:30",
    location: "Hội trường C2 & Sảnh C1",
    maxParticipants: 1500,
    registeredCount: 1120,
    description: "Cơ hội kết nối trực tiếp với hơn 60 doanh nghiệp công nghệ hàng đầu (Viettel, FPT, Samsung, VNG), phỏng vấn tuyển dụng tại chỗ và săn học bổng doanh nghiệp.",
    tags: ["Job Fair", "Thực tập", "Doanh nghiệp"],
  },
  {
    id: "act-2",
    title: "Hiến máu tình nguyện 'Giọt Hồng Bách Khoa' - Đợt 2",
    organizer: "Đội Thanh niên Tình nguyện Bách Khoa",
    category: "volunteer",
    criterionIds: [143],
    date: "2026-09-22",
    time: "07:30 - 11:30",
    location: "Nhà thi đấu Bách Khoa",
    maxParticipants: 500,
    registeredCount: 385,
    description: "Chương trình hiến máu nhân đạo thường niên của tuổi trẻ Bách Khoa với thông điệp Một giọt máu cho đi - Một cuộc đời ở lại.",
    tags: ["Tình nguyện", "Cộng đồng", "Hiến máu"],
  },
  {
    id: "act-3",
    title: "Hackathon Sinh viên Bách Khoa BK-AI Hack 2026",
    organizer: "CLB Trí tuệ Nhân tạo & Trường CNTT&TT",
    category: "academic",
    criterionIds: [121],
    date: "2026-10-04",
    time: "08:00 - 20:00",
    location: "Tòa nhà Thư viện Tạ Quang Bửu",
    maxParticipants: 200,
    registeredCount: 178,
    description: "Cuộc thi lập trình 24h giải quyết bài toán thực tế ứng dụng Large Language Models và thị giác máy tính, tổng giải thưởng 50 triệu đồng.",
    tags: ["Hackathon", "AI", "Lập trình"],
  },
  {
    id: "act-4",
    title: "Giải bóng đá Nam Sinh viên Bách Khoa Cup 2026",
    organizer: "Hội Sinh viên ĐH Bách Khoa Hà Nội",
    category: "sports_arts",
    criterionIds: [137],
    date: "2026-09-26",
    time: "14:00 - 17:00",
    location: "Sân vận động Bách Khoa (SVD2)",
    maxParticipants: 300,
    registeredCount: 280,
    description: "Vòng bảng giải bóng đá truyền thống giữa các liên chi khoa. Cổ vũ và tham gia thi đấu được cộng điểm rèn luyện chính thức.",
    tags: ["Thể thao", "Bóng đá", "BK Cup"],
  },
  {
    id: "act-5",
    title: "Talkshow: Bí quyết chinh phục Học bổng Doanh nghiệp & Du học",
    organizer: "Trung tâm Hỗ trợ Sinh viên & Cựu Sinh viên HUST",
    category: "career",
    criterionIds: [122],
    date: "2026-09-28",
    time: "18:30 - 21:00",
    location: "Hội trường D9-401 & Trực tuyến MS Teams",
    maxParticipants: 400,
    registeredCount: 245,
    description: "Gặp gỡ các diễn giả là cựu sinh viên Bách Khoa đang làm việc tại Silicon Valley và Châu Âu, chia sẻ lộ trình chuẩn bị hồ sơ du học và xin học bổng.",
    tags: ["Học bổng", "Talkshow", "Kỹ năng"],
  },
  {
    id: "act-6",
    title: "Chiến dịch Sinh viên Bách Khoa vì Môi Trường Xanh 2026",
    organizer: "Đoàn Thanh niên ĐHBK Hà Nội",
    category: "community",
    criterionIds: [146],
    date: "2026-10-10",
    time: "07:00 - 10:30",
    location: "Khuôn viên Quảng trường C1 & Ký túc xá Bách Khoa",
    maxParticipants: 600,
    registeredCount: 420,
    description: "Hoạt động dọn dẹp vệ sinh khuôn viên, phân loại rác thải nhựa tại nguồn và đổi rác lấy cây xanh trang trí góc học tập.",
    tags: ["Môi trường", "Đoàn Hội", "Xanh"],
  },
];

export const DEMO_PARTICIPATION: { activityId: string; masv: number; status: Participation }[] = [
  { activityId: "act-1", masv: 20210001, status: "attended" },
  { activityId: "act-3", masv: 20210001, status: "registered" },
  { activityId: "act-4", masv: 20210001, status: "attended" },
];
