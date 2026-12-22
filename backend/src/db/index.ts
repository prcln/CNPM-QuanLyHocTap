import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";
import { isDbAliveError } from "../utils/db-errors.js";
import dotenv from "dotenv";

dotenv.config();

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/FALLBACK_STRING";

export const client = postgres(connectionString, {
  prepare: false,
  max: 10,
  // CSDL ở xa (Supabase): giữ kết nối lâu hơn để ít phải bắt tay TLS lại
  idle_timeout: 300,
  connect_timeout: 5,
});

const realDb = drizzle(client, { schema });

let dbOnline: boolean | null = null;
let lastCheckTime = 0;
const CHECK_INTERVAL_MS = 60_000;
/** Khi đang mất kết nối thì thử lại sớm hơn, để không từ chối đăng nhập suốt một phút. */
const OFFLINE_RETRY_MS = 5_000;
/** Lần kết nối đầu tới CSDL ở xa có thể mất vài giây. */
const CHECK_TIMEOUT_MS = 5_000;

export async function isDbConnected(): Promise<boolean> {
  const now = Date.now();
  if (dbOnline !== null && now - lastCheckTime < (dbOnline ? CHECK_INTERVAL_MS : OFFLINE_RETRY_MS)) {
    return dbOnline;
  }
  // Nhiều request cùng lúc dùng chung một lần kiểm tra
  pendingCheck ??= checkConnection().finally(() => {
    pendingCheck = null;
  });
  return pendingCheck;
}

let pendingCheck: Promise<boolean> | null = null;

async function checkConnection(): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    const res = await Promise.race([
      client`SELECT 1 as ok`,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("DB Timeout")), CHECK_TIMEOUT_MS);
      }),
    ]);
    dbOnline = Boolean(res && res.length > 0);
  } catch {
    dbOnline = false;
  } finally {
    clearTimeout(timer);
  }
  lastCheckTime = Date.now();
  return dbOnline;
}

/** Mở mạch khi mất CSDL; hết thời gian chờ thì cho truy vấn kế tiếp thử lại. */
function isCircuitOpen(): boolean {
  if (dbOnline !== false) return false;
  if (Date.now() - lastCheckTime < OFFLINE_RETRY_MS) return true;
  dbOnline = null;
  return false;
}

export function isDbAvailable(): boolean {
  return dbOnline !== false;
}

export function recordDbFailure(): void {
  dbOnline = false;
  lastCheckTime = Date.now();
}

export function resetCircuitBreaker(): void {
  dbOnline = null;
  lastCheckTime = 0;
}

// Proxy circuit breaker for drizzle queries to ensure NFR-01 resilience
export const db = new Proxy(realDb, {
  get(target: any, prop: string | symbol, receiver: any) {
    if (isCircuitOpen()) {
      throw new Error("Database offline: Circuit breaker is open. Using in-memory store.");
    }

    const orig = Reflect.get(target, prop, receiver);
    if (typeof orig === "function") {
      return function (...args: any[]) {
        if (isCircuitOpen()) {
          throw new Error("Database offline: Circuit breaker is open. Using in-memory store.");
        }

        const queryObj = orig.apply(target, args);
        // Intercept execution only when actually awaited
        if (queryObj && typeof queryObj === "object" && typeof queryObj.then === "function") {
          const originalThen = queryObj.then.bind(queryObj);
          queryObj.then = function (onFulfilled?: any, onRejected?: any) {
            return originalThen(onFulfilled, (err: any) => {
              if (!isDbAliveError(err)) recordDbFailure();
              if (onRejected) {
                return onRejected(err);
              }
              throw err;
            });
          };
        }
        return queryObj;
      };
    }
    return orig;
  },
}) as typeof realDb;
