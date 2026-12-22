import "./test-env.js";
process.env.NODE_ENV = "test";
import http from "http";
import type { AddressInfo } from "net";
import app from "./app.js";
import { upcomingDays } from "./services/ai.service.js";
import { runTool } from "./services/ai.tools.js";
import { gradeRepository } from "./repositories/grade.repository.js";
import { generateAccessToken } from "./utils/jwt.utils.js";

/** DeepSeek giả: không gọi mạng, không tốn phí. Mỗi test đặt `respond` riêng. */
type Handler = (body: any, res: http.ServerResponse, req: http.IncomingMessage) => void;
let respond: Handler;
const requests: any[] = [];

const sse = (res: http.ServerResponse, chunks: object[], done = true) => {
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  res.write(": keep-alive\n\n");
  for (const chunk of chunks) res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  res.end(done ? "data: [DONE]\n\n" : undefined);
};
const text = (content: string) => ({ choices: [{ delta: { content } }] });
const callTool = (name: string) => [
  { choices: [{ delta: { tool_calls: [{ index: 0, id: "call_1", function: { name, arguments: "" } }] } }] },
  { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '{"masv":' } }] } }] },
  { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "20210002}" } }] } }] },
];

async function run() {
  const fake = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      const body = JSON.parse(raw);
      requests.push(body);
      respond(body, res, req);
    });
  });
  await new Promise<void>((r) => fake.listen(0, r));
  process.env.DEEPSEEK_BASE_URL = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  process.env.DEEPSEEK_API_KEY = "test-key";

  const server = await new Promise<http.Server>((r) => {
    const s = app.listen(0, () => r(s));
  });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1/ai`;

  const sv1 = { matk: 3, username: "sv_20210001", role: "SV" };
  const gv = { matk: 2, username: "gv_huong", role: "GV" };
  const post = (path: string, body: object, user: typeof sv1 | null = sv1, signal?: AbortSignal) =>
    fetch(`${url}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(user ? { Authorization: `Bearer ${generateAccessToken(user)}` } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });

  let failed = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`${ok ? "✅" : "❌"} ${label}`);
    if (!ok) failed++;
  };

  // Xác thực và kiểm tra đầu vào
  check((await post("/chat/stream", { message: "hi" }, null)).status === 401, "Chưa đăng nhập bị từ chối (401)");
  check((await post("/chat/stream", { message: " " })).status === 400, "Câu hỏi rỗng bị từ chối (400)");
  check(
    (await post("/chat", { message: "hi", history: [{ role: "system", content: "x" }] })).status === 400,
    "Không cho client chèn role system vào lịch sử (400)"
  );
  check(requests.length === 0, "Request không hợp lệ không gọi tới DeepSeek");

  delete process.env.DEEPSEEK_API_KEY;
  check((await post("/chat", { message: "hi" })).status === 503, "Thiếu API key trả về 503");
  process.env.DEEPSEEK_API_KEY = "test-key";

  // Streaming + tool
  respond = (body, res) =>
    body.messages.at(-1).role === "tool"
      ? sse(res, [text("Bạn học "), text("Kỹ thuật phần mềm")])
      : sse(res, callTool("get_my_schedule"));
  const streamed = await (
    await post("/chat/stream", {
      message: "Lịch học?",
      history: [{ role: "assistant", content: "x".repeat(5000) }],
      studentContext: { courses: ["GIA_MAO"] },
    })
  ).text();
  check(
    streamed.includes('"content":"Bạn học "') && streamed.includes('"done":true'),
    "Streaming trả từng phần và kết thúc bằng done; chấp nhận lịch sử dài"
  );
  const toolResult: string = requests.at(-1).messages.at(-1).content;
  check(
    toolResult.includes("IT3040") && toolResult.includes("06:45 - 09:10") && toolResult.includes("Thứ 2"),
    "Tool lấy lịch thật của người đang đăng nhập"
  );
  check(!toolResult.includes("IT4015"), "Bỏ qua MSSV do model truyền vào, không lộ lịch sinh viên khác");
  check(!JSON.stringify(requests).includes("GIA_MAO"), "Bỏ qua studentContext do client tự gửi");

  // Tool không dừng thì lượt cuối bị cấm gọi tool
  requests.length = 0;
  respond = (body, res) =>
    body.tool_choice === "none" ? sse(res, [text("xong")]) : sse(res, callTool("get_my_grades"));
  const looped = (await (await post("/chat", { message: "Điểm?" })).json()) as any;
  check(looped.reply === "xong" && requests.length === 4, "Giới hạn số lượt gọi tool");

  // Phân quyền tool và dữ liệu
  respond = (_body, res) => sse(res, [text("ok")]);
  await post("/chat", { message: "hi" }, gv);
  const gvTools = requests.at(-1).tools.map((t: any) => t.function.name);
  check(gvTools.length === 1 && gvTools[0] === "get_my_schedule", "Giảng viên chỉ có tool lịch dạy");
  check((await runTool("get_my_grades", gv)).includes("không khả dụng"), "Giảng viên gọi tool điểm sinh viên bị chặn");
  check((await runTool("constructor", sv1)).includes("không khả dụng"), "Tên tool lạ bị chặn");
  const assignments = await runTool("get_my_assignments", sv1);
  check(assignments.includes("Bài tập lớn") && assignments.includes("hanNop"), "Tool bài tập có hạn nộp");
  await gradeRepository.upsertGrade({ masv: 20210001, malh: 4, diemQt: 9 });
  const grades = await runTool("get_my_grades", sv1);
  check(
    grades.includes("Chưa đủ điểm thành phần") && !grades.includes('"F"'),
    "Môn chưa có điểm cuối kỳ không bị tính là trượt"
  );
  check(
    upcomingDays(new Date("2026-12-21T18:00:00Z"))[0] === "Thứ 3 22/12/2026",
    "Ngày hiện tại tính theo giờ Việt Nam"
  );

  // Lỗi từ DeepSeek
  respond = (_body, res) => res.writeHead(402).end('{"error":{"message":"secret detail"}}');
  const noBalance = await (await post("/chat/stream", { message: "hi" })).text();
  check(noBalance.includes("hết số dư") && !noBalance.includes("secret detail"), "Hết số dư báo lỗi rõ, không lộ chi tiết");
  respond = (_body, res) => sse(res, [text("nửa câu")], false);
  const cut = await (await post("/chat/stream", { message: "hi" })).text();
  check(cut.includes('"error"') && !cut.includes('"done"'), "Đứt kết nối giữa chừng được báo lỗi");

  // Nút Dừng
  const upstreamClosed = new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(false), 3000).unref();
    respond = (_body, res) => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(`data: ${JSON.stringify(text("đang trả lời"))}\n\n`);
      res.on("close", () => resolve(true));
    };
  });
  const controller = new AbortController();
  const live = await post("/chat/stream", { message: "hi" }, sv1, controller.signal);
  await live.body!.getReader().read();
  controller.abort();
  check(await upstreamClosed, "Bấm Dừng thì hủy luôn request tới DeepSeek");

  // Giới hạn tần suất theo tài khoản
  respond = (_body, res) => sse(res, [text("ok")]);
  let limited = false;
  for (let i = 0; i < 45 && !limited; i++) limited = (await post("/chat", { message: "hi" })).status === 429;
  check(limited, "Vượt giới hạn câu hỏi trả về 429");
  check((await post("/chat", { message: "hi" }, gv)).status === 200, "Giới hạn tính riêng từng tài khoản");

  if (failed > 0) {
    console.error(`AI tests failed: ${failed} checks failed.`);
    process.exit(1);
  }
  console.log("✅ All AI tests passed!");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
