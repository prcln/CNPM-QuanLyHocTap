import "dotenv/config";
import app from "./app.js";
import { startReminderScheduler } from "./services/reminder.scheduler.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  startReminderScheduler();
  console.log(`Backend running at http://localhost:${PORT}`);
});
