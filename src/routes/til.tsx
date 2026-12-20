import { createFileRoute } from "@tanstack/react-router";
import { allTodayILearneds } from "content-collections";

import { Mdx } from "@/components/mdx";
import { PageTitle } from "@/components/page-title";
import { preloadMdx } from "@/lib/mdx-modules";
import { createPageHead } from "@/lib/metadata";
import { formatDate } from "@/lib/utils";

const tilsDescending = allTodayILearneds.toSorted(
  (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
);

const TodayILearned = () => (
  <section>
    <PageTitle>Today I Learned</PageTitle>

    {tilsDescending.map((til) => (
      <div className="mb-8" key={til.slug}>
        <time
          className="text-muted-foreground relative z-10 -ml-10.5 flex items-center font-mono text-sm font-bold"
          dateTime={til.publishedAt}
        >
          <span className="mr-2 flex size-8 items-center justify-center">
            <span className="border-heading size-3 rounded-full border-2" />
          </span>
          {formatDate(til.publishedAt)}
        </time>
        <div className="prose prose-neutral dark:prose-invert prose-h3:mt-4">
          <Mdx path={til.mdxPath} />
        </div>
      </div>
    ))}
  </section>
);

export const Route = createFileRoute("/til")({
  loader: async () => {
    await Promise.all(
      tilsDescending.map(async (til) => {
        await preloadMdx(til.mdxPath);
      })
    );
  },
  head: () =>
    createPageHead({
      description:
        "Quick learnings and discoveries about development, tools, and technology.",
      path: "/til",
      title: "Today I Learned",
    }),
  component: TodayILearned,
});
