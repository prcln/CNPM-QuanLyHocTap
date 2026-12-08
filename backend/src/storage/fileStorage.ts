import { AppError } from "../utils/response.utils.js";

export interface FileStorage {
  put(key: string, data: Buffer, mime: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

export function createSupabaseStorage(url: string, serviceKey: string, bucket: string): FileStorage {
  const call = async (method: string, key: string, body?: Buffer, mime?: string) => {
    const res = await fetch(`${url.replace(/\/$/, "")}/storage/v1/object/${bucket}/${key}`, {
      method,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        ...(mime ? { "Content-Type": mime } : {}),
      },
      body: body ? new Uint8Array(body) : undefined,
    });
    if (!res.ok) {
      // Chi tiết chỉ ghi log, không trả về client
      console.error(`Storage ${method} ${res.status}: ${await res.text()}`);
      throw new AppError("Kho lưu trữ file đang gặp lỗi, vui lòng thử lại", 502);
    }
    return res;
  };

  return {
    put: async (key, data, mime) => void (await call("POST", key, data, mime)),
    get: async (key) => Buffer.from(await (await call("GET", key)).arrayBuffer()),
    remove: async (key) => void (await call("DELETE", key)),
  };
}

// Chỉ dùng cho test: mất khi tắt tiến trình
function createMemoryStorage(): FileStorage {
  const files = new Map<string, Buffer>();
  return {
    put: async (key, data) => void files.set(key, Buffer.from(data)),
    get: async (key) => {
      const data = files.get(key);
      if (!data) throw new AppError("Không tìm thấy file", 404);
      return data;
    },
    remove: async (key) => void files.delete(key),
  };
}

let storage: FileStorage | undefined;

export function getFileStorage(): FileStorage {
  if (storage) return storage;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_BUCKET, NODE_ENV } = process.env;
  if (NODE_ENV === "test") return (storage = createMemoryStorage());
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError("Máy chủ chưa cấu hình kho lưu trữ file (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)", 503);
  }
  return (storage = createSupabaseStorage(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_BUCKET || "documents"));
}
