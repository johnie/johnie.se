import { Link } from "@tanstack/react-router";
import type { Post } from "content-collections";

import { Views } from "@/components/views";
import { formatDate } from "@/lib/utils";
import type { ViewCounts } from "@/lib/view-counts";

export const PostList = ({
  posts,
  viewCounts,
}: {
  posts: readonly Post[];
  viewCounts: Promise<ViewCounts>;
}) => (
  <div>
    {posts.map((post) => (
      <Link
        className="group hover:bg-surface active:bg-muted -mx-4 flex gap-x-4 rounded-xl border-none px-4 py-4 transition-colors active:duration-0"
        params={{ slug: post.slug }}
        to="/writing/$slug"
        key={post.slug}
      >
        <div className="flex w-full flex-col">
          <p className="text-body text-sm tracking-tight md:text-base">
            {post.title}
          </p>
          <div className="text-muted-foreground flex items-center text-sm">
            <p>{formatDate(post.publishedAt)}</p>
            <span className="mx-4">•</span>
            <p>{post.readingTime}</p>
            <span className="mx-4">•</span>
            <Views counts={viewCounts} slug={post.slug} />
          </div>
        </div>
      </Link>
    ))}
  </div>
);
