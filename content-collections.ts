import { defineCollection, defineConfig } from "@content-collections/core";
import type { CollectionContext } from "@content-collections/core";
import calcReadingTime from "reading-time";
import { z } from "zod";

import { dateSchema, PostSchema } from "./lib/content-schema";
import {
  findChangelogConflicts,
  USES_CHANGELOG_ID,
  usesItemId,
} from "./lib/uses-changelog";

const collectionDocuments = async <T>({
  collection,
}: {
  collection: CollectionContext<T>["collection"];
}) => await collection.documents();

const toMdxEntry = <
  T extends { _meta: { filePath: string; path: string }; content: string },
>(
  directory: string,
  { content: _content, ...rest }: T
) => ({
  ...rest,
  mdxPath: `/${directory}${rest._meta.filePath}`,
  slug: rest._meta.path,
});

const POSTS_DIRECTORY = "content/";
const PAGES_DIRECTORY = "content/page/";
const TILS_DIRECTORY = "content/til/";

const Post = defineCollection({
  directory: POSTS_DIRECTORY,
  include: "*.mdx",
  name: "Post",
  schema: PostSchema,
  transform: (document) => ({
    ...toMdxEntry(POSTS_DIRECTORY, document),
    readingTime: calcReadingTime(document.content, { wordsPerMinute: 275 })
      .text,
  }),
});

const Page = defineCollection({
  directory: PAGES_DIRECTORY,
  include: "*.mdx",
  name: "Page",
  schema: z.object({
    content: z.string(),
    intro: z.string().optional(),
    summary: z.string(),
    title: z.string(),
  }),
  transform: (document) => toMdxEntry(PAGES_DIRECTORY, document),
});

const Work = defineCollection({
  directory: "content/work/",
  include: "*.yml",
  name: "Work",
  parser: "yaml",
  schema: z.object({
    company: z.string(),
    endYear: z.number().int().optional(),
    image: z.string(),
    present: z.boolean().optional(),
    role: z.string(),
    startYear: z.number().int(),
    url: z.url().optional(),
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
    image: z.string(),
    name: z.string(),
    order: z.number().optional(),
    projectType: z.string().optional(),
    url: z.url(),
  }),
});

const TodayILearned = defineCollection({
  directory: TILS_DIRECTORY,
  include: "*.mdx",
  name: "TodayILearned",
  schema: z.object({
    content: z.string(),
    publishedAt: dateSchema,
  }),
  transform: (document) => toMdxEntry(TILS_DIRECTORY, document),
});

const UsesSection = defineCollection({
  directory: "content/uses/",
  include: "*.yml",
  name: "UsesSection",
  parser: "yaml",
  schema: z.object({
    description: z.string().trim().min(1).optional(),
    expanded: z
      .boolean()
      .default(false)
      .describe(
        'Show every item instead of a short preview with a "Show more" toggle.'
      ),
    items: z
      .array(
        z.object({
          description: z.string().trim().min(1),
          name: z.string().trim().min(1),
          post: z
            .string()
            .trim()
            .min(1)
            .optional()
            .describe(
              "Slug of a post about this item, linked under its description."
            ),
          url: z.url({ protocol: /^https$/u }),
        })
      )
      .min(1, "A uses section needs at least one item"),
    order: z.number().int(),
    title: z.string(),
  }),
  transform: async (document, context) => {
    const posts = context.documents(Post);
    const sections = await collectionDocuments(context);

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

      if (slug === undefined) {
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
    summary: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("One line on what the update was about."),
  }),
  transform: async (document, context) => {
    const sectionTitles = new Map(
      context
        .documents(UsesSection)
        .flatMap((section) =>
          section.items.map((item) => [item.name, section.title] as const)
        )
    );

    const conflictsOfItemsLastChangedHere = findChangelogConflicts(
      await collectionDocuments(context),
      new Set(sectionTitles.keys())
    ).filter(({ update }) => update._meta.filePath === document._meta.filePath);

    if (conflictsOfItemsLastChangedHere.length > 0) {
      throw new Error(
        conflictsOfItemsLastChangedHere.map(({ message }) => message).join("\n")
      );
    }

    const changes = document.changes.map((change) => {
      const section =
        change.type === "removed" ? undefined : sectionTitles.get(change.item);

      return {
        ...change,
        link:
          section === undefined
            ? undefined
            : { id: usesItemId(change.item), section },
      };
    });

    return { ...document, changes, id: document._meta.path };
  },
});

export default defineConfig({
  content: [Post, Page, Work, Project, TodayILearned, UsesSection, UsesUpdate],
});
