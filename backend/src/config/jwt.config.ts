import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

function readSecret(value: string | undefined, name: string, devDefault: string): string {
  if (value) return value;
  if (isProduction) {
    throw new Error(`Thiếu biến môi trường ${name}: không được dùng secret mặc định ở production`);
  }
  return devDefault;
}

export const jwtConfig = {
  accessSecret: readSecret(process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET, "JWT_ACCESS_SECRET", "dev_only_access_secret"),
  refreshSecret: readSecret(process.env.JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET", "dev_only_refresh_secret"),
  accessExpiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || "15m") as string,
  refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || "7d") as string,
  refreshCookieName: process.env.JWT_REFRESH_COOKIE_NAME || "refreshToken",
  refreshCookieMaxAge: 7 * 24 * 60 * 60 * 1000,
  isProduction,
};
