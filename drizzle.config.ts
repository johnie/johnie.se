import { createEnv } from "@t3-oss/env-core";
import { defineConfig } from "drizzle-kit";
import { z } from "zod";

import { d1DatabaseId } from "./lib/db/cloudflare.ts";

const env = createEnv({
  emptyStringAsUndefined: true,
  runtimeEnv: process.env,
  server: {
    CLOUDFLARE_ACCOUNT_ID: z.string().min(1),
    CLOUDFLARE_D1_TOKEN: z.string().min(1),
  },
});

export default defineConfig({
  dbCredentials: {
    accountId: env.CLOUDFLARE_ACCOUNT_ID,
    databaseId: d1DatabaseId,
    token: env.CLOUDFLARE_D1_TOKEN,
  },
  dialect: "sqlite",
  driver: "d1-http",
  out: "./lib/db/migrations",
  schema: "./lib/db/schema.ts",
});
