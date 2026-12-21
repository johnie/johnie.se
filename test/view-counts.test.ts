import { sql } from "drizzle-orm";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { createEdgeCache } from "@/lib/edge-cache";
import { createViewCounts } from "@/lib/view-counts";
import {
  createLocalDatabase,
  createMemoryCacheStore,
} from "@/test/helpers/local-runtime";
import type { LocalDatabase } from "@/test/helpers/local-runtime";

const isKnownSlug = (slug: string) => ["a", "b"].includes(slug);

describe("View counts", () => {
  let database: LocalDatabase;

  beforeAll(async () => {
    database = await createLocalDatabase();

    return async () => {
      await database.dispose();
    };
  });

  beforeEach(async () => {
    await database.reset();
  });

  const setup = (now?: () => number) => {
    const { db } = database;

    return {
      db,
      viewCounts: createViewCounts({
        cache: createEdgeCache(createMemoryCacheStore(now)),
        db,
        isKnownSlug,
      }),
    };
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("atomically counts concurrent increments per slug", async () => {
    const { viewCounts } = setup();

    await Promise.all([
      viewCounts.increment("a"),
      viewCounts.increment("a"),
      viewCounts.increment("b"),
    ]);

    await expect(viewCounts.all()).resolves.toStrictEqual({ a: 2, b: 1 });
  });

  it("ignores slugs that are not posts", async () => {
    const { viewCounts } = setup();

    await viewCounts.increment("not-a-post");
    await viewCounts.increment("a");

    await expect(viewCounts.all()).resolves.toStrictEqual({ a: 1 });
  });

  it("serves cached counts until the cache entry expires", async () => {
    let now = 0;
    const { viewCounts } = setup(() => now);

    await viewCounts.increment("a");

    await expect(viewCounts.all()).resolves.toStrictEqual({ a: 1 });

    await viewCounts.increment("a");
    now = 59_999;

    await expect(viewCounts.all()).resolves.toStrictEqual({ a: 1 });

    now = 60_000;

    await expect(viewCounts.all()).resolves.toStrictEqual({ a: 2 });
  });

  it("degrades to no counts when the database fails", async () => {
    const consoleError = vi.spyOn(console, "error");
    const { db, viewCounts } = setup();

    await db.run(sql`DROP TABLE "VIEWS"`);

    await viewCounts.increment("a");

    await expect(viewCounts.all()).resolves.toStrictEqual({});
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to increment view count:",
      expect.any(Error)
    );
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to get view counts:",
      expect.any(Error)
    );
  });

  it("does not record views when a preview has no database binding", async () => {
    const viewCounts = createViewCounts({
      cache: createEdgeCache(createMemoryCacheStore()),
      db: undefined,
      isKnownSlug,
    });

    await viewCounts.increment("a");

    await expect(viewCounts.all()).resolves.toStrictEqual({});
  });
});
