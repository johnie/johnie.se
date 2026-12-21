import { sql } from "drizzle-orm";

import type { Database } from "@/lib/db/database";
import { views } from "@/lib/db/schema";
import type { EdgeCache } from "@/lib/edge-cache";

const COUNTS_CACHE_KEY = "views-counts";
const COUNTS_TTL_SECONDS = 60;

export type ViewCounts = Record<string, number>;

export interface ViewCountsModule {
  /**
   * Every slug's count. Served from the edge cache, so counts can lag by
   * 60 seconds; increments do not invalidate the cached row-set. Resolves
   * to `{}` when the database is unavailable.
   */
  all: () => Promise<ViewCounts>;
  /** Adds one view to `slug`; unknown slugs are ignored. Failures are logged, never thrown. */
  increment: (slug: string) => Promise<void>;
}

export const createViewCounts = ({
  cache,
  db,
  isKnownSlug,
}: {
  cache: EdgeCache;
  db: Database | undefined;
  isKnownSlug: (slug: string) => boolean;
}) => {
  const viewCounts: ViewCountsModule = {
    all: async () => {
      if (!db) {
        return {};
      }

      try {
        return await cache(COUNTS_CACHE_KEY, COUNTS_TTL_SECONDS, async () => {
          const rows = await db
            .select({ count: views.count, slug: views.slug })
            .from(views);

          return Object.fromEntries(
            rows.map((row) => [row.slug, row.count])
          ) satisfies ViewCounts;
        });
      } catch (error) {
        console.error("Failed to get view counts:", error);

        return {};
      }
    },
    increment: async (slug) => {
      if (!db || !isKnownSlug(slug)) {
        return;
      }

      try {
        await db
          .insert(views)
          .values({ count: 1, slug })
          .onConflictDoUpdate({
            set: {
              count: sql`${views.count} + 1`,
              updatedAt: sql`CURRENT_TIMESTAMP`,
            },
            target: views.slug,
          });
      } catch (error) {
        console.error("Failed to increment view count:", error);
      }
    },
  };

  return viewCounts;
};
