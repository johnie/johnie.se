# Plan 005: Count views only for posts that exist

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'lib/view-counts.ts' 'lib/views.server.ts' 'test/view-counts.test.ts'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

`incrementView` is a public endpoint that accepts any string of 1 to 100 characters as a slug and stores a row for it. Anyone can add unlimited rows to the D1 database. `getViewCounts` reads the whole table and sends every row to visitors of the pages that show counts, so junk rows would also make those pages heavier. No junk rows were visible in the live payload on 2026-12-21.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

`lib/views.functions.ts:10-18` validates only the length:

```ts
export const incrementView = createServerFn({ method: "POST" }).validator(
  z.object({ slug: z.string().min(1).max(100) })
);
```

- `lib/view-counts.ts:52-55` inserts whatever slug it gets: `increment: async (slug) => { if (!db) { return; }`.
- `lib/views.server.ts` creates the module with `cache` and `db`.
- `lib/writing.ts` exports `writing.posts`, the list of real posts.
- `createViewCounts` takes its dependencies as arguments so tests can replace them. The new check follows that pattern.

Repo conventions that apply:

- Ultracite lint is strict. It rejects explicit return types on functions, and most comments. Allowed comments are TSDoc on exports and single-line `WARNING:` comments. Use the code below as written; it passes.
- Never edit generated files: `src/routeTree.gen.ts`, `.content-collections/`, `.cloudflare/`.
- Do not run `tsc` directly. `pnpm typecheck` generates the types it needs.

## Commands you will need

| Purpose    | Command                          | Expected on success |
| ---------- | -------------------------------- | ------------------- |
| Install    | `pnpm install --frozen-lockfile` | exit 0              |
| Auto-fix   | `pnpm fix`                       | exit 0              |
| Lint       | `pnpm check`                     | exit 0              |
| Typecheck  | `pnpm typecheck`                 | exit 0              |
| Unit tests | `pnpm test`                      | all pass            |
| Build      | `pnpm build`                     | exit 0              |

## Scope

**In scope** (the only files you may change, besides your row in `plans/README.md`):

- `lib/view-counts.ts`
- `lib/views.server.ts`
- `test/view-counts.test.ts`

**Out of scope**:

- `lib/views.functions.ts`. Keep its Zod length check as the first gate.
- `lib/db/schema.ts` and any `db:*` command.
- Rate limiting or bot filtering of views on real posts.

## Git workflow

- Branch: `fix/view-slugs`
- Commit message: `fix(views): ignore views for unknown slugs`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Ignore unknown slugs

```diff
--- a/lib/view-counts.ts
+++ b/lib/view-counts.ts
@@ -16,16 +16,18 @@ export interface ViewCountsModule {
    * to `{}` when the database is unavailable.
    */
   all: () => Promise<ViewCounts>;
-  /** Adds one view to `slug`. Failures are logged, never thrown. */
+  /** Adds one view to `slug`; unknown slugs are ignored. Failures are logged, never thrown. */
   increment: (slug: string) => Promise<void>;
 }

 export const createViewCounts = ({
   cache,
   db,
+  isKnownSlug,
 }: {
   cache: EdgeCache;
   db: Database | undefined;
+  isKnownSlug: (slug: string) => boolean;
 }) => {
   const viewCounts: ViewCountsModule = {
     all: async () => {
@@ -50,7 +52,7 @@ export const createViewCounts = ({
       }
     },
     increment: async (slug) => {
-      if (!db) {
+      if (!db || !isKnownSlug(slug)) {
         return;
       }

--- a/lib/views.server.ts
+++ b/lib/views.server.ts
@@ -1,8 +1,10 @@
 import { db } from "@/lib/db.server";
 import { createEdgeCache } from "@/lib/edge-cache";
 import { createViewCounts } from "@/lib/view-counts";
+import { writing } from "@/lib/writing";

 export const viewCounts = createViewCounts({
   cache: createEdgeCache(caches),
   db,
+  isKnownSlug: (slug) => writing.posts.some((post) => post.slug === slug),
 });
```

**Verify**: `pnpm typecheck` → fails only in `test/view-counts.test.ts`, because `isKnownSlug` is missing there

### Step 2: Update the tests

```diff
--- a/test/view-counts.test.ts
+++ b/test/view-counts.test.ts
@@ -17,6 +17,8 @@ import {
 } from "@/test/helpers/local-runtime";
 import type { LocalDatabase } from "@/test/helpers/local-runtime";

+const isKnownSlug = (slug: string) => ["a", "b"].includes(slug);
+
 describe("View counts", () => {
   let database: LocalDatabase;

@@ -40,6 +42,7 @@ describe("View counts", () => {
       viewCounts: createViewCounts({
         cache: createEdgeCache(createMemoryCacheStore(now)),
         db,
+        isKnownSlug,
       }),
     };
   };
@@ -60,6 +63,15 @@ describe("View counts", () => {
     await expect(viewCounts.all()).resolves.toStrictEqual({ a: 2, b: 1 });
   });

+  it("ignores slugs that are not posts", async () => {
+    const { viewCounts } = setup();
+
+    await viewCounts.increment("not-a-post");
+    await viewCounts.increment("a");
+
+    await expect(viewCounts.all()).resolves.toStrictEqual({ a: 1 });
+  });
+
   it("serves cached counts until the cache entry expires", async () => {
     let now = 0;
     const { viewCounts } = setup(() => now);
@@ -101,6 +113,7 @@ describe("View counts", () => {
     const viewCounts = createViewCounts({
       cache: createEdgeCache(createMemoryCacheStore()),
       db: undefined,
+      isKnownSlug,
     });

     await viewCounts.increment("a");
```

**Verify**: `pnpm test test/view-counts.test.ts` → all pass, including `ignores slugs that are not posts`

## Test plan

One new test, `ignores slugs that are not posts`, in `test/view-counts.test.ts`. It uses the suite's in-memory D1.

## Done criteria

All must hold:

- [ ] `pnpm test test/view-counts.test.ts` passes with the new test
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- `incrementView` turns out to be called for something other than posts.

## Maintenance notes

- If another content type gets view counts, extend `isKnownSlug` in `lib/views.server.ts`. Otherwise its views are silently ignored.
- Renaming a post starts its count from zero, as it does today.
