import "./test-env.js";
import app from "./app.js";
import { Server } from "http";

const PORT = 3099;

async function runRateLimitTests() {
  console.log("==================================================");
  console.log("🧪 STARTING RATE LIMIT & BRUTE-FORCE TESTS");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(PORT, () => resolve(s));
  });

  const baseUrl = `http://localhost:${PORT}`;

  function assert(condition: boolean, testName: string, extraInfo?: any) {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${testName}`, extraInfo ?? "");
      failed++;
    }
  }

  try {
    // 1. General Rate Limit Headers
    console.log("\n--- 1. General Rate Limit Headers ---");
    const res1 = await fetch(`${baseUrl}/health`);
    // health is skipped, let's test a regular endpoint or metrics or swagger or api route
    const res2 = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "", password: "" }),
    });
    const limitHeader = res2.headers.get("X-RateLimit-Limit");
    const remainingHeader = res2.headers.get("X-RateLimit-Remaining");
    assert(Boolean(limitHeader), "Rate limit header X-RateLimit-Limit is present");
    assert(Boolean(remainingHeader), "Rate limit header X-RateLimit-Remaining is present");

    // 2. Login Brute-Force Protection Test
    console.log("\n--- 2. Login Brute-Force Protection (429 & Retry-After) ---");
    const testUsername = `brute_test_${Date.now()}`;
    // Send 5 failed login attempts (assuming maxFailedAttempts = 5)
    let lastStatus = 200;
    let lastResponse: any = null;
    let retryAfterHeader: string | null = null;

    for (let i = 1; i <= 6; i++) {
      const loginAttempt = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: testUsername, password: "wrongpassword" }),
      });
      lastStatus = loginAttempt.status;
      lastResponse = await loginAttempt.json();
      retryAfterHeader = loginAttempt.headers.get("Retry-After");
      console.log(`  Attempt ${i}: Status ${lastStatus}`);
    }

    assert(lastStatus === 429, "Excessive failed login attempts result in HTTP 429 Too Many Requests");
    assert(Boolean(retryAfterHeader), "HTTP 429 response includes Retry-After header");
    assert(
      lastResponse.code === 429 && Array.isArray(lastResponse.details),
      "429 response has correct error structure and details"
    );

  } catch (err) {
    console.error("Test execution error:", err);
    failed++;
  } finally {
    server.close();
    console.log("==================================================");
    console.log(`📊 TESTS COMPLETE: Passed=${passed}, Failed=${failed}`);
    console.log("==================================================");
    if (failed > 0) {
      process.exit(1);
    }
  }
}

runRateLimitTests();
