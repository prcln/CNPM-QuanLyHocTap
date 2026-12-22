// Import file này ĐẦU TIÊN. Test ghi dữ liệu nên không bao giờ dùng CSDL trong .env:
// chỉ dùng TEST_DATABASE_URL (một CSDL vứt đi, vừa migrate + seed), nếu không thì bộ nhớ.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgresql://x:x@127.0.0.1:1/none";
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.ALLOW_MEMORY_FALLBACK = "true";
