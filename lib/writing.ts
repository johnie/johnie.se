import { allPosts } from "content-collections";
import type { Post } from "content-collections";

import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { createPageHead, ogImageUrl, serializeJsonLd } from "@/lib/metadata";
import type { JsonLd } from "@/lib/metadata";

export interface Writing {
  posts: readonly Post[];
  /** Posts grouped by UTC publication year, newest year and Post first. */
  postsByYear: readonly (readonly [year: string, posts: readonly Post[]])[];
  find: (slug: string) => Post | undefined;
}

export const createWriting = (unordered: readonly Post[]) => {
  const posts = unordered.toSorted(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );

  const postsByYear: [string, Post[]][] = [];

  for (const post of posts) {
    const year = new Date(post.publishedAt).getUTCFullYear().toString();
    const group = postsByYear.at(-1);

    if (group?.[0] === year) {
      group[1].push(post);
    } else {
      postsByYear.push([year, [post]]);
    }
  }

  const indexed: Writing = {
    find: (slug) => posts.find((post) => post.slug === slug),
    posts,
    postsByYear,
  };

  return indexed;
};

export const writing = createWriting(allPosts);

export const postUrl = (post: Pick<Post, "slug">) =>
  `${SITE_URL}/writing/${post.slug}`;

const postImageUrl = (post: Pick<Post, "image" | "title">) =>
  post.image === undefined
    ? ogImageUrl(post.title)
    : `${SITE_URL}${post.image}`;

export const postHead = (post: Post) =>
  createPageHead({
    description: post.summary,
    image: postImageUrl(post),
    openGraph: [
      { property: "article:published_time", content: post.publishedAt },
      ...(post.updatedAt === undefined
        ? []
        : [{ property: "article:modified_time", content: post.updatedAt }]),
    ],
    path: `/writing/${post.slug}`,
    socialTitle: post.title,
    title: post.seoTitle ?? post.title,
    type: "article",
  });

export const postJsonLd = (post: Post) => {
  const url = postUrl(post);

  const blogPosting: JsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    author: { "@type": "Person", name: SITE_NAME },
    datePublished: post.publishedAt,
    description: post.summary,
    headline: post.title,
    image: postImageUrl(post),
    url,
  };

  if (post.updatedAt !== undefined) {
    blogPosting.dateModified = post.updatedAt;
  }

  return {
    blogPosting: serializeJsonLd(blogPosting),
    breadcrumbs: serializeJsonLd({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", item: SITE_URL, name: "Home", position: 1 },
        {
          "@type": "ListItem",
          item: `${SITE_URL}/writing`,
          name: "Writing",
          position: 2,
        },
        { "@type": "ListItem", item: url, name: post.title, position: 3 },
      ],
    }),
  };
};
