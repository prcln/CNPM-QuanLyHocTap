import fs from "fs";
import path from "path";
import { client } from "./index.js";

export async function runMigrations() {
  try {
    console.log("=== Running ERD Database Migrations ===");
    // G2: Luôn dùng path.resolve(__dirname, ...) thay vì process.cwd()
    const dir = path.resolve(__dirname, "./migrations");

    if (!fs.existsSync(dir)) {
      throw new Error(`Migration directory not found at: ${dir}`);
    }

    // Mọi file đều dùng IF NOT EXISTS nên chạy lại an toàn
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      console.log(`- ${file}`);
      await client.unsafe(fs.readFileSync(path.join(dir, file), "utf-8"));
    }

    console.log("✅ All ERD tables have been migrated successfully!");
  } catch (error: any) {
    console.error("❌ Migration failed:", error.message || error);
    throw error;
  }
}

if (require.main === module || process.argv[1]?.includes("migrate")) {
  runMigrations()
    .then(async () => {
      await client.end();
      process.exit(0);
    })
    .catch(async () => {
      await client.end();
      process.exit(1);
    });
}

