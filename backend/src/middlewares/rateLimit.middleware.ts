import { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/response.utils.js";
import { verifyAccessToken } from "../utils/jwt.utils.js";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
  skip?: (req: Request) => boolean;
  /** Khóa tính hạn mức; mặc định theo tài khoản đã đăng nhập, nếu không thì theo IP. */
  keyFn?: (req: Request) => string;
}

/** Bộ đếm theo cửa sổ trượt, tự dọn bản ghi cũ để không rò rỉ bộ nhớ. */
class SlidingWindowStore {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly windowMs: number) {
    setInterval(() => {
      for (const key of this.hits.keys()) this.recent(key);
    }, 5 * 60 * 1000).unref();
  }

  /** Các mốc còn trong cửa sổ; xóa khóa nếu không còn mốc nào. */
  recent(key: string): number[] {
    const now = Date.now();
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length === 0) this.hits.delete(key);
    else this.hits.set(key, list);
    return list;
  }

  add(key: string): void {
    const list = this.recent(key);
    list.push(Date.now());
    this.hits.set(key, list);
  }

  clear(key: string): void {
    this.hits.delete(key);
  }

  /** Số giây đến khi mốc cũ nhất rời cửa sổ (tối thiểu 1). */
  retryAfterSeconds(key: string): number {
    const [oldest] = this.recent(key);
    return oldest === undefined ? 1 : Math.max(1, Math.ceil((oldest + this.windowMs - Date.now()) / 1000));
  }
}

/** IP do Express xác định: chỉ tin X-Forwarded-For khi đã bật `trust proxy` (xem TRUST_PROXY). */
export function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown-client";
}

/**
 * Danh tính tính hạn mức: tài khoản nếu access token hợp lệ (đã kiểm tra chữ ký nên client
 * không tự đổi được), ngược lại là IP. Nhiều người dùng chung mạng nhờ vậy không chặn lẫn nhau.
 */
export function rateLimitKey(req: Request): string {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      return `user:${verifyAccessToken(header.slice(7)).matk}`;
    } catch {
      // Token sai hoặc hết hạn: tính theo IP
    }
  }
  return `ip:${clientIp(req)}`;
}

export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs = 15 * 60 * 1000,
    max = 300,
    message = "Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau.",
    skip,
    keyFn = rateLimitKey,
  } = options;

  const store = new SlidingWindowStore(windowMs);

  return (req: Request, res: Response, next: NextFunction): void => {
    if (skip && skip(req)) {
      return next();
    }

    const key = keyFn(req);
    const used = store.recent(key).length;

    res.setHeader("X-RateLimit-Limit", max);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, max - used - 1));
    res.setHeader("X-RateLimit-Reset", Math.ceil((Date.now() + windowMs) / 1000));

    if (used >= max) {
      res.setHeader("Retry-After", store.retryAfterSeconds(key));
      sendError(res, 429, message, [
        { field: "rate_limit", message: `Vượt quá giới hạn ${max} yêu cầu mỗi ${Math.round(windowMs / 60000)} phút.` },
      ]);
      return;
    }

    store.add(key);
    next();
  };
}

interface LoginThrottleOptions {
  windowMs: number;
  /** Số lần sai tối đa cho mỗi tên đăng nhập trong cửa sổ. */
  maxPerAccount: number;
  /** Số lần sai tối đa cho mỗi IP (cao hơn, vì nhiều người dùng chung mạng trường). */
  maxPerIp: number;
}

/**
 * Chặn dò mật khẩu: chỉ đếm lần đăng nhập SAI (401), theo tài khoản và theo IP.
 * Đăng nhập đúng xóa bộ đếm của tài khoản. Bị chặn thì trả 429 kèm Retry-After
 * mà không kiểm tra mật khẩu, nên kẻ tấn công không biết lần thử cuối có đúng hay không.
 */
export function createLoginThrottle(options: LoginThrottleOptions) {
  const { windowMs, maxPerAccount, maxPerIp } = options;
  const store = new SlidingWindowStore(windowMs);

  return (req: Request, res: Response, next: NextFunction): void => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const accountKey = `acct:${username}`;
    const ipKey = `ip:${clientIp(req)}`;

    const checks: Array<[string, number]> = [[ipKey, maxPerIp]];
    if (username) checks.push([accountKey, maxPerAccount]);
    for (const [key, limit] of checks) {
      if (store.recent(key).length >= limit) {
        res.setHeader("Retry-After", store.retryAfterSeconds(key));
        sendError(res, 429, "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.", [
          { field: "rate_limit", message: `Tạm khóa đăng nhập ${Math.ceil(store.retryAfterSeconds(key) / 60)} phút.` },
        ]);
        return;
      }
    }

    res.on("finish", () => {
      if (res.statusCode === 401) {
        if (username) store.add(accountKey);
        store.add(ipKey);
      } else if (res.statusCode < 400 && username) {
        store.clear(accountKey);
      }
    });
    next();
  };
}

function intFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

/** Cấu hình đọc từ biến môi trường (xem .env.example). */
export const rateLimitConfig = {
  windowMs: intFromEnv("RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
  max: intFromEnv("RATE_LIMIT_MAX", 300),
  loginWindowMs: intFromEnv("LOGIN_RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
  loginMaxPerAccount: intFromEnv("LOGIN_MAX_FAILURES_PER_ACCOUNT", 5),
  loginMaxPerIp: intFromEnv("LOGIN_MAX_FAILURES_PER_IP", 30),
};

/**
 * TRUST_PROXY: số lớp proxy tin cậy (vd 1), hoặc "loopback", "uniquelocal"...
 * Không đặt thì Express bỏ qua X-Forwarded-For và dùng địa chỉ kết nối thật.
 */
export function trustProxySetting(): boolean | number | string {
  const raw = process.env.TRUST_PROXY?.trim();
  if (!raw || raw === "false") return false;
  if (raw === "true") return 1; // `true` sẽ tin mọi X-Forwarded-For, nên chỉ nhận 1 lớp
  return /^\d+$/.test(raw) ? Number(raw) : raw;
}
