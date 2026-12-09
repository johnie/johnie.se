import { env } from "cloudflare:workers";

import { createDatabase } from "@/lib/db/database";

export const db = env.DB ? createDatabase(env.DB) : undefined;
