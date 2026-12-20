import { describe, expect, it } from "vitest";
import { z } from "zod";

import { PostSchema } from "@/lib/content-schema";
import { createWriting, postHead, postJsonLd } from "@/lib/writing";
import { postFixture } from "@/test/helpers/content.fixture";

const meta = (head: ReturnType<typeof postHead>, property: string) =>
  head.meta
    .filter(
      (tag) =>
        ("property" in tag && tag.property === property) ||
        ("name" in tag && tag.name === property)
    )
    .map((tag) => tag.content);

const blogPostingSchema = z.object({
  dateModified: z.string().optional(),
  datePublished: z.string(),
  headline: z.string(),
  image: z.string(),
  url: z.string(),
});

const parseBlogPosting = (json: string) =>
  blogPostingSchema.parse(JSON.parse(json));

describe("Post frontmatter", () => {
  const requiredFields = {
    content: "",
    publishedAt: "2026-03-01",
    summary: "A summary",
    title: "A title",
  };

  it("accepts absent optional fields and normalizes explicit dates", () => {
    const withoutOptional = PostSchema.parse(requiredFields);

    const withOptional = PostSchema.parse({
      ...requiredFields,
      seoTitle: " Search title ",
      updatedAt: "2026-03-02",
    });

    expect(withoutOptional.updatedAt).toBeUndefined();
    expect(withoutOptional.seoTitle).toBeUndefined();
    expect(withOptional.publishedAt).toBe("2026-03-01T00:00:00.000Z");
    expect(withOptional.updatedAt).toBe("2026-03-02T00:00:00.000Z");
    expect(withOptional.seoTitle).toBe("Search title");
  });

  it("rejects invalid update dates and blank search titles", () => {
    expect(
      PostSchema.safeParse({ ...requiredFields, updatedAt: "invalid" }).success
    ).toBeFalsy();
    expect(
      PostSchema.safeParse({ ...requiredFields, seoTitle: "  " }).success
    ).toBeFalsy();
  });
});

describe(createWriting, () => {
  const writing = createWriting([
    postFixture({ publishedAt: "2024-06-01T00:00:00.000Z", slug: "middle" }),
    postFixture({ publishedAt: "2025-01-01T00:00:00.000Z", slug: "newest" }),
    postFixture({ publishedAt: "2023-12-31T23:30:00.000Z", slug: "oldest" }),
    postFixture({ publishedAt: "2024-02-01T00:00:00.000Z", slug: "early" }),
  ]);

  it("orders Posts newest first", () => {
    expect(writing.posts.map((post) => post.slug)).toStrictEqual([
      "newest",
      "middle",
      "early",
      "oldest",
    ]);
  });

  it("groups Posts by UTC year, newest year first", () => {
    const previousTimezone = process.env.TZ;

    try {
      process.env.TZ = "Asia/Tokyo";

      expect(new Date("2023-12-31T23:30:00.000Z").getFullYear()).toBe(2024);

      const grouped = createWriting(writing.posts).postsByYear;

      expect(
        grouped.map(([year, posts]) => [year, posts.map((post) => post.slug)])
      ).toStrictEqual([
        ["2025", ["newest"]],
        ["2024", ["middle", "early"]],
        ["2023", ["oldest"]],
      ]);
    } finally {
      if (previousTimezone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTimezone;
      }
    }
  });

  it("finds a Post by slug and misses unknown slugs", () => {
    expect(writing.find("early")?.slug).toBe("early");
    expect(writing.find("missing")).toBeUndefined();
  });
});

describe("Post SEO facts", () => {
  const post = postFixture({
    updatedAt: "2026-03-02T10:00:00.000Z",
    publishedAt: "2026-03-01T00:00:00.000Z",
    slug: "hello",
    title: "Hello </script> world",
  });

  it("points canonical, og:url and JSON-LD at the same Post URL", () => {
    const head = postHead(post);
    const blogPosting = parseBlogPosting(postJsonLd(post).blogPosting);

    expect(head.links).toStrictEqual([
      { href: "https://johnie.se/writing/hello", rel: "canonical" },
    ]);
    expect(meta(head, "og:url")).toStrictEqual([
      "https://johnie.se/writing/hello",
    ]);
    expect(blogPosting.url).toBe("https://johnie.se/writing/hello");
  });

  it.each([
    {
      image: undefined,
      expected: "https://johnie.se/og?title=Hello%20%3C%2Fscript%3E%20world",
    },
    {
      image: "/images/hello.png",
      expected: "https://johnie.se/images/hello.png",
    },
  ])(
    "uses $expected across social metadata and JSON-LD",
    ({ image, expected }) => {
      const withImage = { ...post, image };
      const head = postHead(withImage);

      expect(meta(head, "og:image")).toStrictEqual([expected]);
      expect(meta(head, "twitter:image")).toStrictEqual([expected]);
      expect(parseBlogPosting(postJsonLd(withImage).blogPosting).image).toBe(
        expected
      );
    }
  );

  it("reports the same modified date in head and JSON-LD", () => {
    const blogPosting = parseBlogPosting(postJsonLd(post).blogPosting);

    expect(meta(postHead(post), "article:modified_time")).toStrictEqual([
      "2026-03-02T10:00:00.000Z",
    ]);
    expect(blogPosting.dateModified).toBe("2026-03-02T10:00:00.000Z");
  });

  it("preserves the published date and omits an unknown modification date", () => {
    const withoutUpdate = postFixture({
      publishedAt: "2026-03-01T00:00:00.000Z",
      slug: "unmodified",
    });

    const head = postHead(withoutUpdate);
    const blogPosting = parseBlogPosting(postJsonLd(withoutUpdate).blogPosting);

    expect(meta(head, "article:published_time")).toStrictEqual([
      withoutUpdate.publishedAt,
    ]);
    expect(meta(head, "article:modified_time")).toStrictEqual([]);
    expect(blogPosting.datePublished).toBe(withoutUpdate.publishedAt);
    expect(blogPosting).not.toHaveProperty("dateModified");
  });

  it("uses the optional search title only for the HTML title", () => {
    const withSeoTitle = { ...post, seoTitle: "A search title" };
    const head = postHead(withSeoTitle);
    const blogPosting = parseBlogPosting(postJsonLd(withSeoTitle).blogPosting);

    expect(head.meta).toContainEqual({
      title: "A search title | Johnie Hjelm",
    });
    expect(meta(head, "og:title")).toStrictEqual([post.title]);
    expect(meta(head, "twitter:title")).toStrictEqual([post.title]);
    expect(blogPosting.headline).toBe(post.title);
    expect(postHead(post).meta).toContainEqual({
      title: `${post.title} | Johnie Hjelm`,
    });
  });

  it("escapes < so a title cannot close the JSON-LD script", () => {
    const { blogPosting, breadcrumbs } = postJsonLd(post);

    expect(blogPosting).not.toContain("</script>");
    expect(breadcrumbs).not.toContain("</script>");
    expect(parseBlogPosting(blogPosting).headline).toBe(post.title);
  });
});
