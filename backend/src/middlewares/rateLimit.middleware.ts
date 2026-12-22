import { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/response.utils.js";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
  skip?: (req: Request) => boolean;
}

interface ClientRecord {
  timestamps: number[];
}

export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs = 15 * 60 * 1000,
    max = 300,
    message = "Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau.",
    skip,
  } = options;

  const clientStore = new Map<string, ClientRecord>();

  // Cleanup old records every 5 minutes to prevent memory leak
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of clientStore.entries()) {
      record.timestamps = record.timestamps.filter((t) => now - t < windowMs);
      if (record.timestamps.length === 0) {
        clientStore.delete(key);
      }
    }
  }, 5 * 60 * 1000).unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (skip && skip(req)) {
      return next();
    }

    const authUser = (req as any).user;
    let identifier = "";
    if (authUser && authUser.matk) {
      identifier = `user:${authUser.matk}`;
    } else if (authUser && authUser.username) {
      identifier = `user:${authUser.username}`;
    } else {
      const clientIp =
        req.ip ||
        (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        req.socket.remoteAddress ||
        "unknown-client";
      identifier = `ip:${clientIp}`;
    }

    const now = Date.now();
    let record = clientStore.get(identifier);

    if (!record) {
      record = { timestamps: [] };
      clientStore.set(identifier, record);
    }

    // Filter out timestamps outside window
    record.timestamps = record.timestamps.filter((t) => now - t < windowMs);

    res.setHeader("X-RateLimit-Limit", max);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, max - record.timestamps.length - 1));
    res.setHeader("X-RateLimit-Reset", Math.ceil((now + windowMs) / 1000));

    if (record.timestamps.length >= max) {
      res.setHeader("Retry-After", Math.ceil(windowMs / 1000));
      sendError(res, 429, message, [
        { field: "rate_limit", message: `Vượt quá giới hạn ${max} yêu cầu mỗi ${Math.round(windowMs / 60000)} phút.` },
      ]);
      return;
    }

    record.timestamps.push(now);
    next();
  };
}

interface LoginRateLimitOptions {
  windowMs?: number;
  maxFailedAttempts?: number;
  message?: string;
}

export function createLoginRateLimiter(options: LoginRateLimitOptions = {}) {
  const windowMs = options.windowMs || (process.env.LOGIN_RATE_LIMIT_WINDOW_MS ? parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS, 10) : 15 * 60 * 1000);
  const maxFailedAttempts = options.maxFailedAttempts || (process.env.LOGIN_RATE_LIMIT_MAX ? parseInt(process.env.LOGIN_RATE_LIMIT_MAX, 10) : 5);
  const message = options.message || "Tài khoản tạm thời bị khóa do đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.";

  const failedStore = new Map<string, ClientRecord>();

  // Cleanup old records every 5 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of failedStore.entries()) {
      record.timestamps = record.timestamps.filter((t) => now - t < windowMs);
      if (record.timestamps.length === 0) {
        failedStore.delete(key);
      }
    }
  }, 5 * 60 * 1000).unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const clientIp =
      req.ip ||
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.socket.remoteAddress ||
      "unknown-client";

    const keys = [`ip:${clientIp}`];
    if (username) {
      keys.push(`username:${username}`);
    }

    const now = Date.now();

    // Check if any key exceeded failed attempts
    for (const key of keys) {
      const record = failedStore.get(key);
      if (record) {
        record.timestamps = record.timestamps.filter((t) => now - t < windowMs);
        if (record.timestamps.length >= maxFailedAttempts) {
          res.setHeader("Retry-After", Math.ceil(windowMs / 1000));
          sendError(res, 429, message, [
            { field: "login_rate_limit", message: `Quá số lần đăng nhập sai. Vui lòng thử lại sau ${Math.round(windowMs / 60000)} phút.` },
          ]);
          return;
        }
      }
    }

    // Intercept response finish / failure to record failed attempts when status is 401/400
    const originalJson = res.json.bind(res);
    res.json = function (body: any) {
      if (res.statusCode === 401 || (body && body.code === 401)) {
        for (const key of keys) {
          let record = failedStore.get(key);
          if (!record) {
            record = { timestamps: [] };
            failedStore.set(key, record);
          }
          record.timestamps.push(now);
        }
      }
      return originalJson(body);
    };

    next();
  };
}


