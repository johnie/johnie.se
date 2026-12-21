import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { ViewCounts } from "@/lib/view-counts";
import { viewCounts } from "@/lib/views.server";

export const getViewCounts = createServerFn({ method: "GET" }).handler(
  async () => await viewCounts.all()
);

/** Never rejects: a failed request drops the counts instead of replacing the page with an error. */
export const loadViewCounts = async () => {
  try {
    return await getViewCounts();
  } catch (error) {
    console.error("Failed to load view counts:", error);

    const noCounts: ViewCounts = {};

    return noCounts;
  }
};

export const incrementView = createServerFn({ method: "POST" })
  .validator(z.object({ slug: z.string().min(1).max(100) }))
  .handler(async ({ data }) => {
    if (import.meta.env.DEV) {
      return;
    }

    await viewCounts.increment(data.slug);
  });
