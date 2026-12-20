import { allPages } from "content-collections";
import type { Page } from "content-collections";

import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";
import { usesUpdatedAt } from "@/lib/uses";
import { postUrl, writing } from "@/lib/writing";
import type { Writing } from "@/lib/writing";
import type { FileRouteTypes } from "@/src/routeTree.gen";

interface SitemapRule {
  changeFrequency: "monthly" | "weekly";
  priority: number;
}

interface SitemapEntry extends SitemapRule {
  lastModified?: string;
  url: string;
}

const LISTED_PER_PAGE_OR_POST = null;
const NOT_INDEXABLE = null;

const ROUTES: Record<FileRouteTypes["to"], SitemapRule | null> = {
  "/": { changeFrequency: "weekly", priority: 1 },
  "/$slug": LISTED_PER_PAGE_OR_POST,
  "/about": { changeFrequency: "monthly", priority: 0.8 },
  "/feed.xml": NOT_INDEXABLE,
  "/og": NOT_INDEXABLE,
  "/robots.txt": NOT_INDEXABLE,
  "/sitemap.xml": NOT_INDEXABLE,
  "/til": { changeFrequency: "weekly", priority: 0.6 },
  "/uses": { changeFrequency: "monthly", priority: 0.6 },
  "/wp-admin": NOT_INDEXABLE,
  "/writing": { changeFrequency: "weekly", priority: 0.9 },
  "/writing/$slug": LISTED_PER_PAGE_OR_POST,
};

const isFileRoute = (path: string): path is FileRouteTypes["to"] =>
  Object.hasOwn(ROUTES, path);

const renderUrl = (entry: SitemapEntry) => {
  const lastModified =
    entry.lastModified === undefined
      ? ""
      : `<lastmod>${entry.lastModified}</lastmod>`;

  return `<url><loc>${entry.url}</loc>${lastModified}<changefreq>${entry.changeFrequency}</changefreq><priority>${entry.priority}</priority></url>`;
};

export interface SiteIndex {
  feed: (builtAt: Date) => string;
  robots: () => string;
  sitemap: () => string;
}

export const createSiteIndex = ({
  pages,
  usesUpdatedAt: usesLastModified,
  writing: { posts },
}: {
  pages: readonly Page[];
  /** The latest uses changelog date, the sitemap date for /uses. */
  usesUpdatedAt?: string;
  writing: Pick<Writing, "posts">;
}) => {
  const index: SiteIndex = {
    feed: (builtAt) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}</link>
    <description>${SITE_DESCRIPTION}</description>
    <language>en</language>
    <lastBuildDate>${builtAt.toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    ${posts
      .map(
        (post) => `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${postUrl(post)}</link>
      <guid isPermaLink="true">${postUrl(post)}</guid>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>
      <description><![CDATA[${post.summary}]]></description>
    </item>`
      )
      .join("")}
  </channel>
</rss>`,
    robots: () =>
      `User-Agent: *\nAllow: /\n\nHost: ${SITE_URL}\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    sitemap: () => {
      const routes: SitemapEntry[] = Object.entries(ROUTES).flatMap(
        ([path, rule]) =>
          rule
            ? [
                {
                  ...rule,
                  lastModified: path === "/uses" ? usesLastModified : undefined,
                  url: new URL(path, SITE_URL).toString(),
                },
              ]
            : []
      );

      const pageEntries: SitemapEntry[] = pages
        .filter((page) => !isFileRoute(`/${page.slug}`))
        .map((page) => ({
          changeFrequency: "monthly",
          priority: 0.5,
          url: `${SITE_URL}/${page.slug}`,
        }));

      const postEntries: SitemapEntry[] = posts.map((post) => ({
        changeFrequency: "monthly",
        lastModified: post.updatedAt,
        priority: 0.7,
        url: postUrl(post),
      }));

      const urls = [...routes, ...pageEntries, ...postEntries]
        .map(renderUrl)
        .join("");

      return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
    },
  };

  return index;
};

export const siteIndex = createSiteIndex({
  pages: allPages,
  usesUpdatedAt,
  writing,
});
