import { existsSync } from "node:fs";

// Load local development env for integration tests (no-op in CI where DATABASE_URL is set).
if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}
