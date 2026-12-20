import { Await } from "@tanstack/react-router";
import { Suspense } from "react";
import type { ReactNode } from "react";

import { formatCount } from "@/lib/utils";
import type { ViewCounts } from "@/lib/view-counts";

/** Streams the view count of `slug`; `fallback` holds its place while counts load. */
export const Views = ({
  counts,
  fallback = null,
  slug,
}: {
  counts: Promise<ViewCounts>;
  fallback?: ReactNode;
  slug: string;
}) => (
  <Suspense fallback={fallback}>
    <Await promise={counts}>
      {(resolved) => <p>{`${formatCount(resolved[slug] ?? 0)} views`}</p>}
    </Await>
  </Suspense>
);
