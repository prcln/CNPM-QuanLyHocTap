import "dotenv/config";
import app from "./app.js";
import { isDbConnected, resetCircuitBreaker } from "./db/index.js";
import { runMigrations } from "./db/migrate.js";
import { startReminderScheduler } from "./services/reminder.scheduler.js";

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  if (await isDbConnected()) {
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
