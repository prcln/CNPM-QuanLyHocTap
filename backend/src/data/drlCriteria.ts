// Khung tiêu chí điểm rèn luyện HUST áp dụng từ học kỳ 2026-1.
// Chỉ gồm định nghĩa tiêu chí và điểm trần, không chứa dữ liệu của sinh viên nào.
// `id` là mã tiêu chí ổn định: luôn tham chiếu bằng id, không so khớp theo tên.

export interface DrlRule {
  id: number;
  name: string;
  maxPoints: number;
}

export interface DrlGroup {
  id: number;
  name: string;
  maxPoints: number;
  rules: DrlRule[];
}

export interface DrlSection {
  id: number;
  name: string;
  maxPoints: number;
  groups: DrlGroup[];
}

export const DRL_CRITERIA: DrlSection[] = [
  {
    id: 1,
    name: "Chấp hành pháp luật và nội quy, quy chế của nhà trường",
    maxPoints: 25,
    groups: [
      {
        id: 17,
        name: "Chấp hành các quy định của pháp luật đối với công dân",
        maxPoints: 15,
        rules: [
          { id: 114, name: "Hiểu biết và chấp hành pháp luật của Nhà nước, quy định của nhà trường và nơi cư trú", maxPoints: 6 },
          { id: 115, name: "Tham gia Sinh hoạt công dân do nhà trường tổ chức", maxPoints: 6 },
          { id: 116, name: "Khai báo thông tin liên lạc và nơi cư trú theo yêu cầu của Đại học", maxPoints: 4 },
        ],
      },
      {
        id: 18,
        name: "Chấp hành nội quy, quy chế và các quy định của Đại học",
        maxPoints: 15,
        rules: [
          { id: 117, name: "Tham gia Họp lớp thường kỳ do Trường/Khoa tổ chức", maxPoints: 6 },
          { id: 118, name: "Nắm vững quy định và quy chế của nhà trường", maxPoints: 6 },
          { id: 119, name: "Hoàn thành mục tiêu cam kết học tập và rèn luyện (Kết quả GPA và điểm rèn luyện cuối kỳ đạt từ mức đăng ký đầu kỳ trở lên)", maxPoints: 6 },
        ],
      },
    ],
  },
  {
    id: 2,
    name: "Trách nhiệm, tinh thần và thái độ trong học tập",
    maxPoints: 20,
    groups: [
      {
        id: 19,
        name: "Trách nhiệm và thái độ tham gia các hoạt động học tập",
        maxPoints: 15,
        rules: [
          { id: 120, name: "Có kế hoạch học tập và rèn luyện phù hợp được thầy cô ghi nhận", maxPoints: 3 },
          { id: 121, name: "Tham gia hoạt động, sự kiện liên quan đến NCKH, học thuật, chuyên môn", maxPoints: 3 },
          { id: 122, name: "Tham gia các buổi tư vấn xây dựng kế hoạch, động lực học tập phù hợp", maxPoints: 3 },
          { id: 123, name: "Tham gia hoạt động hướng nghiệp, tìm kiếm thông tin việc làm", maxPoints: 3 },
          { id: 124, name: "Tham gia khóa đào tạo kỹ năng nghề nghiệp, kỹ năng bổ trợ chuyên môn", maxPoints: 6 },
          { id: 125, name: "Chủ động xây dựng, hoàn thiện và cập nhật Portfolio cá nhân theo từng học kỳ.", maxPoints: 3 },
        ],
      },
      {
        id: 20,
        name: "Trách nhiệm và tinh thần tham gia các kỳ thi, cuộc thi",
        maxPoints: 12,
        rules: [
          { id: 126, name: "Tham gia công bố khoa học tại Hội nghị hoặc tạp chí khoa học chuyên ngành", maxPoints: 6 },
          { id: 127, name: "Tham gia các cuộc thi Olympic cấp Đại học, cấp quốc gia, quốc tế", maxPoints: 6 },
          { id: 128, name: "Thành viên CLB học thuật, Lab nghiên cứu, nhóm nghiên cứu, nhóm khởi nghiệp", maxPoints: 6 },
        ],
      },
      {
        id: 21,
        name: "Tinh thần vượt khó, phấn đấu vươn lên trong học tập",
        maxPoints: 8,
        rules: [
          { id: 129, name: "Có nỗ lực trong học tập (GPA kỳ đánh giá cao hơn kỳ trước, giảm mức cảnh báo học tập, hoặc duy trì điểm GPA trên 3.2).", maxPoints: 6 },
          { id: 130, name: "Tham gia các hoạt động tăng cường kỹ năng sử dụng ngoại ngữ được nhà trường ghi nhận", maxPoints: 6 },
          { id: 131, name: "Có chứng chỉ ngoại ngữ quốc tế hoặc tương đương đạt mức TOEIC 600 điểm trở lên (còn hạn)", maxPoints: 6 },
          { id: 132, name: "Được doanh nghiệp tuyển dụng là thực tập sinh và có thời gian thực tập hơn 30 ngày", maxPoints: 6 },
        ],
      },
    ],
  },
  {
    id: 3,
    name: "Trách nhiệm tham gia hoạt động chính trị - xã hội, văn hoá, văn nghệ, thể thao, phòng chống tội phạm, tệ nạn xã hội",
    maxPoints: 20,
    groups: [
      {
        id: 22,
        name: "Trách nhiệm và hiệu quả tham gia các hoạt động rèn luyện về chính trị, xã hội, văn hóa, văn nghệ, thể thao",
        maxPoints: 15,
        rules: [
          { id: 133, name: "Tham gia sự kiện chính trị - xã hội (các Đại hội, Hội nghị, cuộc họp của tổ chức Đảng, Đoàn - Hội từ cấp Chi bộ, Chi đoàn, Chi hội trở lên... và các chương trình mang tính chính trị - xã hội khác).", maxPoints: 3 },
          { id: 134, name: "Tham gia cổ vũ các hoạt động phong trào văn hóa, thể thao", maxPoints: 3 },
          { id: 135, name: "Tham gia các hoạt động thể dục nâng cao sức khỏe được tổ chức bởi các đơn vị hợp pháp", maxPoints: 4 },
          { id: 136, name: "Tham gia các cuộc thi văn hóa, văn nghệ do các tổ chức, đơn vị hợp pháp tổ chức (hát, múa, nhảy, nhạc cụ, hội họa...).", maxPoints: 6 },
          { id: 137, name: "Tham gia các giải thể thao do các tổ chức, đơn vị hợp pháp tổ chức (các môn thể thao chính thức như: chạy, bóng đá, cờ vua, bóng chuyền...).", maxPoints: 6 },
          { id: 138, name: "Tham gia các khóa đào tạo kỹ năng mềm do các đơn vị được Nhà trường công nhận tổ chức.", maxPoints: 6 },
          { id: 139, name: "Thành viên CLB/Tổ/Đội/Nhóm SV hợp pháp, hoạt động về văn nghệ, thể thao, tình nguyện, sở thích", maxPoints: 6 },
        ],
      },
      {
        id: 23,
        name: "Tham gia các hoạt động công ích, tình nguyện, công tác xã hội",
        maxPoints: 12,
        rules: [
          { id: 140, name: "Tham gia hoạt động khảo sát thông tin do Đại học thực hiện", maxPoints: 3 },
          { id: 141, name: "Tham gia các hoạt động tình nguyện (hỗ trợ địa phương, bảo đảm an toàn giao thông khu vực cổng trường, hỗ trợ tổ chức các chương trình và sự kiện của Đại học/Trường/Khoa).", maxPoints: 3 },
          { id: 142, name: "Tham gia phong trào \"cốc trà đá vì cộng đồng\", \"tuổi trẻ Bách khoa Nhân ái\"", maxPoints: 3 },
          { id: 143, name: "Tham gia hiến máu nhân đạo do Đại học và các tổ chức hợp pháp phát động, tổ chức", maxPoints: 6 },
          { id: 144, name: "Tham gia các hoạt động phổ biến, tìm hiểu bản sắc văn hóa dân tộc, văn hóa địa phương, văn hóa trường học,…", maxPoints: 3 },
          { id: 145, name: "Tham gia các đội hình hoặc chiến dịch tình nguyện trong và ngoài Nhà trường (Mùa hè xanh, Tình nguyện mùa đông, Tiếp sức mùa thi, Tư vấn viên đồng đẳng...)", maxPoints: 6 },
        ],
      },
      {
        id: 24,
        name: "Tham gia tuyên truyền, phòng chống tội phạm và tệ nạn xã hội",
        maxPoints: 6,
        rules: [
          { id: 146, name: "Tham gia bảo vệ cảnh quan, môi trường, nếp sống văn minh nơi công cộng.", maxPoints: 4 },
          { id: 147, name: "Tham gia các hoạt động đảm bảo an ninh, trật tự và an toàn trường học.", maxPoints: 4 },
          { id: 148, name: "Tham gia các diễn đàn sinh viên, các buổi toạ đàm xây dựng quy định, quy chế và pháp luật", maxPoints: 4 },
        ],
      },
    ],
  },
  {
    id: 4,
    name: "Điểm ý thức công dân trong quan hệ cộng đồng",
    maxPoints: 15,
    groups: [
      {
        id: 25,
        name: "Tham gia tuyên truyền các chủ trương của Đảng, chính sách, pháp luật của Nhà nước trong cộng đồng",
        maxPoints: 12,
        rules: [
          { id: 149, name: "Có hành động tích cực trên không gian mạng, phù hợp với chủ trương của Đại học và đường lối, chính sách của Nhà nước.", maxPoints: 3 },
          { id: 150, name: "Tham gia tuyên truyền đường lối của Đảng, pháp luật của Nhà nước, quy định của nơi cư trú hoặc quy chế của Đại học được các cấp có thẩm quyền xác nhận.", maxPoints: 3 },
          { id: 151, name: "Tham gia các hoạt động phổ biến chủ chương của Đảng, chính sách, pháp luật của Nhà nước", maxPoints: 4 },
          { id: 152, name: "Tham gia các cuộc thi tìm hiểu lịch sử, văn hóa, truyền thống dân tộc", maxPoints: 4 },
          { id: 153, name: "Góp phần xây dựng tốt hình ảnh sinh viên Bách khoa với các cơ quan, tổ chức hay doanh nghiệp được Đại học ghi nhận", maxPoints: 4 },
        ],
      },
      {
        id: 26,
        name: "Trách nhiệm tham gia các hoạt động xã hội được ghi nhận, biểu dương khen thưởng",
        maxPoints: 12,
        rules: [
          { id: 154, name: "Được giấy khen, bằng khen của tổ chức Đoàn, Hội, Đại học hoặc chính quyền địa phương", maxPoints: 6 },
          { id: 155, name: "Đạt loại Khá trở lên khi tham gia học \"Lớp bồi dưỡng nhận thức về Đảng\".", maxPoints: 6 },
          { id: 156, name: "Được kết nạp Đảng hoặc được chuyển Đảng chính thức.", maxPoints: 6 },
          { id: 157, name: "Được cơ quan, công ty hoặc tổ chức hợp pháp nơi thực tập đánh giá hoàn thành tốt nhiệm vụ trở lên", maxPoints: 6 },
        ],
      },
    ],
  },
  {
    id: 5,
    name: "Trách nhiệm và kết quả tham gia công tác cán bộ lớp, công tác đoàn thể, các tổ chức khác của nhà trường hoặc có thành tích xuất sắc trong học tập và rèn luyện được cơ quan có thẩm quyền khen thưởng",
    maxPoints: 20,
    groups: [
      {
        id: 27,
        name: "Tham gia công tác cán bộ tại Lớp, tổ chức Đoàn - Hội, Tổ/Đội/CLB hợp pháp",
        maxPoints: 6,
        rules: [
          { id: 158, name: "Cán bộ Lớp, Chi bộ, Đoàn - Hội, Tổ/Đội/CLB, trưởng nhóm SV NCKH hoàn thành xuất sắc nhiệm vụ trong kỳ.", maxPoints: 6 },
          { id: 159, name: "Cán bộ Lớp, Chi bộ, Đoàn - Hội, Tổ/Đội/CLB, trưởng nhóm SV NCKH hoàn thành tốt nhiệm vụ trong kỳ.", maxPoints: 4 },
          { id: 160, name: "Cán bộ Lớp, Chi bộ, Đoàn - Hội, Tổ/Đội/CLB, trưởng nhóm SV NCKH hoàn thành nhiệm vụ trong kỳ.", maxPoints: 3 },
        ],
      },
      {
        id: 28,
        name: "Hỗ trợ và tham gia tích cực vào các hoạt động chung của Đại học/Trường/Khoa/Lớp",
        maxPoints: 10,
        rules: [
          { id: 161, name: "Thành viên tích cực thuộc các Tổ/Đội/CLB, nhóm SV NCKH tham gia hỗ trợ triển khai hoạt động của Lớp, Khoa, Trường hoặc Đại học.", maxPoints: 6 },
          { id: 162, name: "Tham gia hỗ trợ triển khai hoạt động của Lớp, Khoa, Trường hoặc Đại học và hoàn thành tốt nhiệm vụ được giao.", maxPoints: 4 },
          { id: 163, name: "Tham gia hỗ trợ triển khai hoạt động của Lớp, Khoa, Trường hoặc Đại học và hoàn thành nhiệm vụ được giao.", maxPoints: 3 },
        ],
      },
      {
        id: 29,
        name: "Có các thành tích trong NCKH, cuộc thi KHKT, khởi nghiệp và các hoạt động khác dành cho sinh viên được cấp có thẩm quyền khen thường",
        maxPoints: 15,
        rules: [
          { id: 164, name: "Đạt giải trong các cuộc thi chính thức cấp Quốc gia, cấp Quốc tế.", maxPoints: 15 },
          { id: 165, name: "Đạt giải trong các cuộc thi chính thức cấp Thành phố,", maxPoints: 12 },
          { id: 166, name: "Đạt giải trong các cuộc thi chính thức cấp Đại học", maxPoints: 10 },
          { id: 167, name: "Được khen thưởng bằng khen, huy chương tương đương cấp Bộ trở lên", maxPoints: 10 },
          { id: 168, name: "Đạt thành tích trong NCKH sinh viên, cuộc thi khoa học kỹ thuật, sáng kiến cải tiến kỹ thuật khởi nghiệp do đơn vị Đại học/Trường/Khoa tổ chức", maxPoints: 8 },
          { id: 169, name: "Đạt danh hiệu \"Sinh viên 5 tốt\" từ cấp Đại học trở lên", maxPoints: 8 },
          { id: 170, name: "Có kết quả học tập và rèn luyện kỳ trước đó đạt mức xuất sắc (GPA ≥ 3.6, RL ≥ 90) trở lên.", maxPoints: 6 },
          { id: 171, name: "Có kết quả học tập và rèn luyện kỳ trước đó đạt mức Giỏi (GPA ≥ 3.2, RL ≥ 80) trở lên.", maxPoints: 4 },
        ],
      },
    ],
  },
];
