import "dotenv/config";
import app from "./app.js";
import { isDbConnected, resetCircuitBreaker } from "./db/index.js";
import { runMigrations } from "./db/migrate.js";
import { startReminderScheduler } from "./services/reminder.scheduler.js";

const PORT = process.env.PORT || 3000;

/** CSDL ở xa có thể chậm ở lần kết nối đầu nên thử vài lần trước khi mở cổng. */
async function connectDb(attempts = 3): Promise<boolean> {
  for (let i = 1; i <= attempts; i++) {
    resetCircuitBreaker();
    if (await isDbConnected()) return true;
    console.warn(`⚠️ Chưa kết nối được CSDL (lần ${i}/${attempts})`);
  }
  return false;
}

async function bootstrap() {
  if (await connectDb()) {
    console.log("✅ Đã kết nối CSDL");
    try {
      await runMigrations();
      resetCircuitBreaker();
    } catch (err: any) {
      console.warn("⚠️ Auto-migration skipped/failed:", err?.message || err);
    }
  }

  app.listen(PORT, () => {
    startReminderScheduler();
    console.log(`Backend running at http://localhost:${PORT}`);
  });
}

void bootstrap();
