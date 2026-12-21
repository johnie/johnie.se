import { db } from "@/lib/db.server";
import { createEdgeCache } from "@/lib/edge-cache";
import { createViewCounts } from "@/lib/view-counts";
import { writing } from "@/lib/writing";

export const viewCounts = createViewCounts({
  cache: createEdgeCache(caches),
  db,
  isKnownSlug: (slug) => writing.posts.some((post) => post.slug === slug),
});
