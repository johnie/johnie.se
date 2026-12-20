import {
  generateSQLiteDrizzleJson,
  generateSQLiteMigration,
} from "drizzle-kit/api";
import { getTableName } from "drizzle-orm";
import { Miniflare } from "miniflare";

import { createDatabase } from "@/lib/db/database";
import type { Database } from "@/lib/db/database";
import { spotify, views } from "@/lib/db/schema";
import type { CacheStore } from "@/lib/edge-cache";

export interface LocalDatabase {
  db: Database;
  dispose: () => Promise<void>;
  reset: () => Promise<void>;
}

/** In-memory D1 with schema reset for isolated tests in one Worker runtime. */
export const createLocalDatabase = async () => {
  const runtime = new Miniflare({
    workers: [
      {
        config: {
          compatibilityDate: "2026-10-01",
          env: { DB: { type: "d1" } },
          manifest: {
            mainModule: "index.js",
            modules: {
              "index.js": { contents: "export default {};", type: "esm" },
            },
          },
          name: "d1-test",
        },
      },
    ],
  });

  try {
    const { DB: binding } = await runtime.getBindings<{ DB: D1Database }>();

    const statements = await generateSQLiteMigration(
      await generateSQLiteDrizzleJson({}),
      await generateSQLiteDrizzleJson({ spotify, views })
    );

    const resetStatements = [
      ...[spotify, views].map(
        (table) => `DROP TABLE IF EXISTS "${getTableName(table)}"`
      ),
      ...statements,
    ].map((statement) => binding.prepare(statement));

    const reset = async () => {
      await binding.batch(resetStatements);
    };

    await reset();

    const local: LocalDatabase = {
      db: createDatabase(binding),
      dispose: async () => {
        await runtime.dispose();
      },
      reset,
    };

    return local;
  } catch (error) {
    await runtime.dispose();
    throw error;
  }
};

const requestKey = (request: RequestInfo | URL) => {
  if (request instanceof Request) {
    return request.url;
  }

  return request.toString();
};

/** An in-memory `CacheStore`; `now` returns milliseconds for max-age expiry. */
export const createMemoryCacheStore = (now: () => number = Date.now) => {
  const entries = new Map<string, { expiresAt: number; response: Response }>();

  const cache: Pick<Cache, "match" | "put"> = {
    match: async (request) => {
      const key = requestKey(request);
      const entry = entries.get(key);
      const expired = entry !== undefined && now() >= entry.expiresAt;

      if (expired) {
        entries.delete(key);
      }

      return await Promise.resolve(
        expired ? undefined : entry?.response.clone()
      );
    },
    put: async (request, response) => {
      const maxAge = response.headers
        .get("Cache-Control")
        ?.match(/(?:^|,)\s*max-age=(?<seconds>\d+)\b/iu);

      entries.set(requestKey(request), {
        expiresAt: maxAge
          ? now() + Number(maxAge.groups?.seconds) * 1000
          : Number.POSITIVE_INFINITY,
        response: new Response(await response.arrayBuffer(), {
          headers: response.headers,
          status: response.status,
        }),
      });
    },
  };

  const store: CacheStore = { open: async () => await Promise.resolve(cache) };

  return store;
};
