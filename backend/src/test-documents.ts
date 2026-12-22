// Import đầu tiên: không bao giờ dùng CSDL trong .env, chỉ TEST_DATABASE_URL hoặc bộ nhớ tạm
import "./test-env.js";
process.env.NODE_ENV = "test";

import http from "http";
import app from "./app.js";

async function run() {
  const { createSupabaseStorage } = await import("./storage/fileStorage.js");
  const server = app.listen(0);
  const base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`;
  let failed = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`${ok ? "✅" : "❌"} ${label}`);
    if (!ok) failed++;
  };

  const login = async (username: string, password: string) => {
    const res = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    return ((await res.json()) as any).accessToken as string;
  };
  const owner = await login("sv_20210001", "123456");
  const other = await login("sv_20210002", "123456");
  const admin = await login("admin", "admin123");

  const call = (method: string, path: string, token?: string, body?: Uint8Array | object) =>
    fetch(`${base}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": body instanceof Uint8Array ? "application/octet-stream" : "application/json" } : {}),
      },
      body: body ? (body instanceof Uint8Array ? new Uint8Array(body) : JSON.stringify(body)) : undefined,
    });

  const pdf = Buffer.from("%PDF-1.4 noi dung 1");
  const pdf2 = Buffer.from("%PDF-1.4 noi dung 2");

  const created = await call("POST", "/documents?filename=Slide%20ch%C6%B0%C6%A1ng%201.pdf&malh=1&moTa=ghi%20chu", owner, pdf);
  const doc = ((await created.json()) as any).data;
  check(created.status === 201 && doc.ten === "Slide chương 1" && doc.malh === 1, "Tải lên PDF và gắn lớp của mình");
  check(!JSON.stringify(doc).includes("storageKey"), "Không lộ storageKey");

  for (const [query, body, status, label] of [
    ["filename=a.exe", Buffer.from("MZ"), 415, "Từ chối định dạng .exe"],
    ["filename=gia.pdf", Buffer.from("MZ khong phai pdf"), 415, "Từ chối file giả đuôi .pdf"],
    ["filename=rong.txt", Buffer.alloc(0), 400, "Từ chối file rỗng"],
    ["filename=to.txt", Buffer.alloc(10 * 1024 * 1024 + 1, 97), 413, "Từ chối file quá 10 MB"],
    ["filename=a.pdf&malh=4", pdf, 400, "Từ chối gắn lớp không tham gia"],
  ] as const) {
    const res = await call("POST", `/documents?${query}`, owner, body);
    check(res.status === status, `${label} (${res.status})`);
  }

  const id = doc.matl;
  for (const [who, token] of [["sinh viên khác", other], ["quản trị viên", admin]] as const) {
    const results = await Promise.all([
      call("GET", `/documents/${id}`, token),
      call("GET", `/documents/${id}/download`, token),
      call("PATCH", `/documents/${id}`, token, { ten: "chiếm" }),
      call("POST", `/documents/${id}/versions?filename=a.pdf`, token, pdf),
      call("DELETE", `/documents/${id}`, token),
    ]);
    check(results.every((r) => r.status === 404), `${who} không xem/tải/sửa/xóa được`);
    const list = ((await (await call("GET", "/documents", token)).json()) as any).data;
    check(list.length === 0, `${who} không thấy trong danh sách`);
  }
  check((await call("GET", `/documents/${id}/download`)).status === 401, "Không đăng nhập thì bị 401");

  const renamed = ((await (await call("PATCH", `/documents/${id}`, owner, { ten: "Chương mở đầu" })).json()) as any).data;
  check(
    renamed.ten === "Chương mở đầu" && renamed.moTa === "ghi chu" && renamed.malh === 1 &&
      renamed.latest.tenFile === "Slide chương 1.pdf" && renamed.createdAt === doc.createdAt,
    "Đổi tên không làm mất metadata"
  );

  const v2 = ((await (await call("POST", `/documents/${id}/versions?filename=v2.pdf`, owner, pdf2)).json()) as any).data;
  check(v2.latest.soPhienBan === 2 && v2.versions.length === 2, "Thêm phiên bản 2");
  const latest = await call("GET", `/documents/${id}/download`, owner);
  const first = await call("GET", `/documents/${id}/download?version=1`, owner);
  check(Buffer.from(await latest.arrayBuffer()).equals(pdf2), "Tải bản mới nhất đúng nội dung");
  check(Buffer.from(await first.arrayBuffer()).equals(pdf), "Tải lại được bản cũ");
  check(latest.headers.get("content-disposition")?.startsWith("attachment") === true, "Trả về dạng tải xuống");

  const again = await login("sv_20210001", "123456");
  const found = ((await (await call("GET", "/documents?search=mở%20đầu&malh=1", again)).json()) as any).data;
  check(found.length === 1, "Đăng nhập lại vẫn tìm thấy theo tên và lớp");

  check((await call("DELETE", `/documents/${id}`, owner)).status === 200, "Chủ sở hữu xóa được");
  check((await call("GET", `/documents/${id}/download`, owner)).status === 404, "Đã xóa thì không tải được");

  // Thư mục
  const folderRes = await call("POST", "/documents/folders", owner, { ten: "Đại số" });
  const folder = ((await folderRes.json()) as any).data;
  check(folderRes.status === 201, "Tạo thư mục");
  check((await call("POST", "/documents/folders", owner, { ten: "đại số" })).status === 409, "Từ chối thư mục trùng tên");
  const inside = ((await (await call("POST", `/documents?filename=bai.pdf&matm=${folder.matm}`, owner, pdf)).json()) as any).data;
  check(inside.matm === folder.matm, "Tải lên thẳng vào thư mục");
  const listIn = async (matm: string | number) =>
    ((await (await call("GET", `/documents?matm=${matm}`, owner)).json()) as any).data.map((d: any) => d.matl);
  check((await listIn(folder.matm)).includes(inside.matl) && !(await listIn("none")).includes(inside.matl), "Lọc theo thư mục");

  const foreign = await Promise.all([
    call("PATCH", `/documents/folders/${folder.matm}`, other, { ten: "x" }),
    call("DELETE", `/documents/folders/${folder.matm}`, other),
    call("POST", `/documents?filename=a.pdf&matm=${folder.matm}`, other, pdf),
  ]);
  check(foreign.every((r) => r.status === 404), "Người khác không dùng được thư mục của bạn");
  const otherFolders = ((await (await call("GET", "/documents/folders", other)).json()) as any).data;
  check(otherFolders.length === 0, "Người khác không thấy thư mục");

  await call("PATCH", `/documents/folders/${folder.matm}`, owner, { ten: "Giải tích" });
  const folders = ((await (await call("GET", "/documents/folders", owner)).json()) as any).data;
  check(folders[0].ten === "Giải tích" && folders[0].soTaiLieu === 1, "Đổi tên thư mục, đếm đúng số tài liệu");
  check((await call("DELETE", `/documents/folders/${folder.matm}`, owner)).status === 200, "Xóa thư mục");
  check((await listIn("none")).includes(inside.matl), "Xóa thư mục không làm mất tài liệu");

  // Tài liệu dạng liên kết
  const linkRes = await call("POST", "/documents/links", owner, { lienKet: "https://example.com/slide?id=1", moTa: "Slide chung" });
  const link = ((await linkRes.json()) as any).data;
  check(linkRes.status === 201 && link.lienKet === "https://example.com/slide?id=1" && link.ten === "example.com", "Lưu liên kết, tên mặc định theo tên miền");
  check(link.latest === undefined && link.versions.length === 0, "Liên kết không có phiên bản tệp");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "ftp://a.com/x", "khong-phai-url", "https://user:pw@a.com/", ""]) {
    check((await call("POST", "/documents/links", owner, { lienKet: bad })).status === 400, `Từ chối liên kết "${bad}"`);
  }
  check((await call("POST", "/documents/links", owner, { lienKet: "https://a.com/" + "x".repeat(2100) })).status === 400, "Từ chối liên kết quá 2048 ký tự");
  check((await call("GET", `/documents/${link.matl}/download`, owner)).status === 400, "Liên kết không tải xuống được");
  check((await call("POST", `/documents/${link.matl}/versions?filename=a.pdf`, owner, pdf)).status === 400, "Liên kết không thêm phiên bản tệp");
  const fileDoc = ((await (await call("POST", "/documents?filename=tep.pdf", owner, pdf)).json()) as any).data;
  check((await call("PATCH", `/documents/${fileDoc.matl}`, owner, { lienKet: "https://a.com/" })).status === 400, "Tài liệu tệp không đổi được URL");
  const edited = ((await (await call("PATCH", `/documents/${link.matl}`, owner, { lienKet: "https://example.org/moi" })).json()) as any).data;
  check(edited.lienKet === "https://example.org/moi", "Sửa URL của liên kết");
  const foundLink = ((await (await call("GET", "/documents?search=example.org", owner)).json()) as any).data;
  check(foundLink.length === 1 && foundLink[0].matl === link.matl, "Tìm thấy liên kết theo URL");
  const foreignLink = await Promise.all([
    call("GET", `/documents/${link.matl}`, other),
    call("PATCH", `/documents/${link.matl}`, other, { lienKet: "https://hack.com/" }),
    call("DELETE", `/documents/${link.matl}`, other),
  ]);
  check(foreignLink.every((r) => r.status === 404), "Người khác không xem/sửa/xóa được liên kết");
  check((await call("POST", "/documents/links", undefined, { lienKet: "https://a.com/" })).status === 401, "Lưu liên kết cần đăng nhập");

  // Adapter Supabase: kiểm tra hình dạng request với máy chủ giả (không phải Supabase thật)
  const seen: string[] = [];
  const stub = http.createServer((req, res) => {
    seen.push(`${req.method} ${req.url} ${req.headers.apikey}`);
    res.statusCode = req.url!.endsWith("loi") ? 500 : 200;
    res.end("abc");
  });
  await new Promise<void>((resolve) => stub.listen(0, resolve));
  const storage = createSupabaseStorage(`http://127.0.0.1:${(stub.address() as any).port}/`, "k", "documents");
  await storage.put("3/x", pdf, "application/pdf");
  const got = (await storage.get("3/x")).toString();
  const error = await storage.get("loi").catch((e) => e);
  check(seen[0] === "POST /storage/v1/object/documents/3/x k" && got === "abc", "Adapter gọi đúng đường dẫn Storage");
  check(error.statusCode === 502, "Lỗi Storage thành 502");

  stub.close();
  server.close();
  console.log(failed ? `❌ ${failed} lỗi` : "Tất cả kiểm thử tài liệu đạt");
  process.exit(failed ? 1 : 0);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
