import { createFileRoute, Link } from "@tanstack/react-router";

import { PageTitle } from "@/components/page-title";
import { Views } from "@/components/views";
import { createPageHead } from "@/lib/metadata";
import { formatDate } from "@/lib/utils";
import { loadViewCounts } from "@/lib/views.functions";
import { writing } from "@/lib/writing";

const BlogPage = () => {
  const { viewCounts } = Route.useLoaderData();
  const { postsByYear } = writing;

  return (
    <section>
      <PageTitle>Thoughts. Tools. Leadership.</PageTitle>
      <p className="text-muted-foreground mb-8 leading-6.25">
        Here you&lsquo;ll find my thoughts on AI-augmented engineering,
        leadership for makers, productivity systems, and the occasional personal
        reflection. With 15+ years in tech, I write about what actually works,
        and what I&lsquo;m still figuring out.
      </p>
      <div className="space-y-8">
        {postsByYear.map(([year, posts]) => (
          <div key={year}>
            <div className="first:pt-0">
              <span className="text-muted-foreground text-sm font-medium">
                {year}
              </span>
            </div>
            {posts.map((post) => (
              <Link
                className="group hover:bg-surface active:bg-muted -mx-4 flex gap-x-4 rounded-xl border-none px-4 py-4 transition-colors active:duration-0"
                to="/writing/$slug"
                params={{ slug: post.slug }}
                key={post.slug}
              >
                <div className="flex w-full flex-col space-y-1">
                  <p className="text-body leading-snug tracking-tight">
                    {post.title}
                  </p>
                  <div className="text-muted-foreground flex items-center gap-3 text-sm">
                    <p>{formatDate(post.publishedAt)}</p>
                    <span>•</span>
                    <p>{post.readingTime}</p>
                    <span>•</span>
                    <Views
                      counts={viewCounts}
                      fallback={<p className="h-4" />}
                      slug={post.slug}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
};

export const Route = createFileRoute("/writing/")({
  loader: () => ({ viewCounts: loadViewCounts() }),
  head: () =>
    createPageHead({
      description:
        "Thoughts on AI-augmented engineering, leadership, and productivity systems.",
      path: "/writing",
      title: "Writing",
    }),
  component: BlogPage,
});
