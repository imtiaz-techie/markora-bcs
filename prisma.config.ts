import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // DIRECT_URL is for hosts whose DATABASE_URL goes through a connection pooler.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
