import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";

import { Mdx } from "@/components/mdx";
import { Views } from "@/components/views";
import { assertFound } from "@/lib/found";
import { preloadMdx } from "@/lib/mdx-modules";
import { cn, formatDate } from "@/lib/utils";
import { incrementView, loadViewCounts } from "@/lib/views.functions";
import { postHead, postJsonLd, writing } from "@/lib/writing";

const recordView = async (slug: string) => {
  try {
    await incrementView({ data: { slug } });
  } catch (error) {
    console.error("Failed to record view:", error);
  }
};

const Post = () => {
  const { post, viewCounts } = Route.useLoaderData();
  const jsonLd = postJsonLd(post);

  useEffect(() => {
    void recordView(post.slug);
  }, [post.slug]);

  return (
    <section>
      <script type="application/ld+json">{jsonLd.blogPosting}</script>
      <script type="application/ld+json">{jsonLd.breadcrumbs}</script>
      <Link
        className="text-muted-foreground hover:text-heading relative mb-4 inline-block text-sm font-semibold transition-colors duration-150"
        to="/writing"
      >
        <svg
          aria-hidden="true"
          className="-mt-1 mr-1 inline-block h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M15 19l-7-7 7-7"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        </svg>
        <span>Writing</span>
      </Link>
      <h1 className="from-strong to-body tracking-title bg-linear-to-r bg-clip-text text-3xl font-bold text-transparent">
        {post.title}
      </h1>
      <div className="text-muted-foreground mt-2 mb-8 flex items-center justify-between text-sm">
        <p>{formatDate(post.publishedAt)}</p>
        <div className="flex gap-2">
          <p>{post.readingTime}</p>
          <span>•</span>
          <Views
            counts={viewCounts}
            fallback={<p className="h-5" />}
            slug={post.slug}
          />
        </div>
      </div>
      <article
        className={cn("prose prose-neutral dark:prose-invert", {
          leadertext: post.leading,
        })}
      >
        <Mdx path={post.mdxPath} />
      </article>
    </section>
  );
};

export const Route = createFileRoute("/writing/$slug")({
  loader: async ({ params }) => {
    const post = writing.find(params.slug);

    assertFound(post);

    const viewCounts = loadViewCounts();
    await preloadMdx(post.mdxPath);

    return { post, viewCounts };
  },
  head: ({ loaderData }) => (loaderData ? postHead(loaderData.post) : {}),
  component: Post,
});
