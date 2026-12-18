import { defineCollection, defineConfig } from "@content-collections/core";
import calcReadingTime from "reading-time";
import { z } from "zod";

import { dateSchema, PostSchema } from "./lib/content-schema";
import {
  findChangelogConflicts,
  USES_CHANGELOG_ID,
  usesItemId,
} from "./lib/uses-changelog";

const Post = defineCollection({
  directory: "content/",
  include: "*.mdx",
  name: "Post",
  schema: PostSchema,
  transform: (document) => {
    const { content, ...rest } = document;
    const slug = document._meta.path;

    const readingTime = calcReadingTime(content, {
      wordsPerMinute: 275,
    }).text;

    return {
      ...rest,
      mdxPath: `/content/${document._meta.filePath}`,
      readingTime,
      slug,
    };
  },
});

const Page = defineCollection({
  directory: "content/page/",
  include: "*.mdx",
  name: "Page",
  schema: z.object({
    content: z.string(),
    intro: z.string().optional(),
    summary: z.string(),
    title: z.string(),
  }),
  transform: (document) => {
    const { content: _content, ...rest } = document;
    const slug = document._meta.path;

    return {
      ...rest,
      mdxPath: `/content/page/${document._meta.filePath}`,
      slug,
    };
  },
});

const Work = defineCollection({
  directory: "content/work/",
  include: "*.yml",
  name: "Work",
  parser: "yaml",
  schema: z.object({
    company: z.string(),
    endYear: z.number().int().optional(),
    image: z.string().optional(),
    present: z.boolean().optional(),
    role: z.string(),
    startYear: z.number().int(),
    url: z.string().optional(),
  }),
});

const Project = defineCollection({
  directory: "content/projects/",
  include: "*.yml",
  name: "Project",
  parser: "yaml",
  schema: z.object({
    active: z.boolean().optional(),
    description: z.string(),
    image: z.string().optional(),
    name: z.string(),
    order: z.number().optional(),
    projectType: z.string().optional(),
    url: z.string().optional(),
  }),
});

export const TodayILearned = defineCollection({
  directory: "content/til",
  include: "*.mdx",
  name: "TodayILearned",
  schema: z.object({
    content: z.string(),
    publishedAt: dateSchema,
  }),
  transform: (document) => {
    const { content: _content, ...rest } = document;
    const slug = document._meta.path;

    return {
      ...rest,
      mdxPath: `/content/til/${document._meta.filePath}`,
      slug,
    };
  },
});

const UsesSection = defineCollection({
  directory: "content/uses/",
  include: "*.yml",
  name: "UsesSection",
  parser: "yaml",
  schema: z.object({
    description: z.string().trim().min(1).optional(),
    /** Show every item instead of a short preview with a "Show more" toggle. */
    expanded: z.boolean().default(false),
    items: z
      .array(
        z.object({
          description: z.string().trim().min(1),
          name: z.string().trim().min(1),
          /** Slug of a post about this item, linked under its description. */
          post: z.string().trim().min(1).optional(),
          url: z.url({ protocol: /^https$/u }),
        })
      )
      .min(1, "A uses section needs at least one item"),
    order: z.number().int(),
    title: z.string(),
  }),
  transform: async (document, context) => {
    const posts = context.documents(Post);
    const sections = await context.collection.documents();

    const anchors = [
      USES_CHANGELOG_ID,
      ...sections.flatMap((section) => [
        section._meta.path,
        ...section.items.map((item) => usesItemId(item.name)),
      ]),
    ];

    const items = document.items.map(({ post: slug, ...item }) => {
      const id = usesItemId(item.name);

      if (anchors.filter((anchor) => anchor === id).length > 1) {
        throw new Error(
          `Uses item "${item.name}" shares the #${id} anchor with another item or section`
        );
      }

      if (!slug) {
        return { ...item, id, post: undefined };
      }

      const post = posts.find((entry) => entry._meta.path === slug);

      if (!post) {
        throw new Error(
          `Uses item "${item.name}" links to unknown post "${slug}"`
        );
      }

      return { ...item, id, post: { slug, title: post.title } };
    });

    return {
      ...document,
      id: document._meta.path,
      items,
    };
  },
});

const usesChangeNote = z.string().trim().min(1).optional();
const usesChangeItem = z.string().trim().min(1);

const UsesUpdate = defineCollection({
  directory: "content/uses/changelog/",
  include: "*.yml",
  name: "UsesUpdate",
  parser: "yaml",
  schema: z.object({
    changes: z
      .array(
        z.discriminatedUnion("type", [
          z.object({
            item: usesChangeItem,
            note: usesChangeNote,
            type: z.literal("added"),
          }),
          z.object({
            item: usesChangeItem,
            note: usesChangeNote,
            type: z.literal("removed"),
          }),
          z.object({
            from: usesChangeItem,
            item: usesChangeItem,
            note: usesChangeNote,
            type: z.literal("swapped"),
          }),
        ])
      )
      .min(1, "A uses update needs at least one change"),
    date: dateSchema,
    /** One line on what the update was about. */
    summary: z.string().trim().min(1).optional(),
  }),
  transform: async (document, context) => {
    const sectionTitles = new Map(
      context
        .documents(UsesSection)
        .flatMap((section) =>
          section.items.map((item) => [item.name, section.title] as const)
        )
    );

    // Each update reports the conflicts of the items it changed last.
    const conflicts = findChangelogConflicts(
      await context.collection.documents(),
      new Set(sectionTitles.keys())
    ).filter(({ update }) => update._meta.filePath === document._meta.filePath);

    if (conflicts.length > 0) {
      throw new Error(conflicts.map(({ message }) => message).join("\n"));
    }

    const changes = document.changes.map((change) => {
      const section =
        change.type === "removed" ? undefined : sectionTitles.get(change.item);

      return {
        ...change,
        link: section ? { id: usesItemId(change.item), section } : undefined,
      };
    });

    return { ...document, changes, id: document._meta.path };
  },
});

export default defineConfig({
  content: [Post, Page, Work, Project, TodayILearned, UsesSection, UsesUpdate],
});
