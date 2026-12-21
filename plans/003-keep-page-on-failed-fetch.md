# Plan 003: Keep the page visible when a background request or code chunk fails

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'components/error-page.tsx' 'lib/spotify.functions.ts' 'lib/views.functions.ts' 'src/router.tsx' 'src/routes/__root.tsx' 'src/routes/index.tsx' 'src/routes/writing/index.tsx' 'src/routes/writing/$slug.tsx'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

View counts and the Spotify line are decoration, but a failed request for either replaces the whole page with an unstyled "Something went wrong!" and no navigation. This was reproduced in Chrome by blocking the view-count request during a click from `/about` to `/writing`. A missing post chunk has the same effect. That can happen to a tab left open across a deploy, once the old hashed files are gone.

After this plan, a failed request only hides the decoration. Any other failure shows a styled message inside the normal layout, with a button that reloads the page.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

The server handlers already catch their own errors. The gap is in the browser, where the request itself can fail. The loaders return un-awaited promises, and `<Await>` throws when one rejects:

- `src/routes/__root.tsx:139`: `loader: () => ({ song: getSpotifySong(), year: new Date().getFullYear() }),`
- `src/routes/index.tsx:81` and `src/routes/writing/index.tsx:64`: `loader: () => ({ viewCounts: getViewCounts() }),`
- `src/routes/writing/$slug.tsx:85`: `const viewCounts = getViewCounts();`
- `components/views.tsx:19` and `components/footer.tsx:16` render these with `<Await>`.

`src/router.tsx` sets no `defaultErrorComponent`, so errors reach the root and remove the navigation:

```tsx
export const getRouter = () =>
  createRouter({
    defaultPreload: "intent",
    routeTree,
    scrollRestoration: true,
  });
```

`components/not-found.tsx` is the style reference for the new error page.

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

- `components/error-page.tsx`
- `lib/spotify.functions.ts`
- `lib/views.functions.ts`
- `src/router.tsx`
- `src/routes/__root.tsx`
- `src/routes/index.tsx`
- `src/routes/writing/index.tsx`
- `src/routes/writing/$slug.tsx`

**Out of scope**:

- `lib/now-playing.ts` and `lib/view-counts.ts`. Server-side handling already works.
- Automatic reloads on a chunk error. They can loop while the visitor is offline.
- `components/views.tsx`. After a failed request it shows "0 views", as it already does when the database is down.

## Git workflow

- Branch: `fix/failed-fetch-page`
- Commit message: `fix(router): keep the page when a background request fails`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Add loaders that never reject

```diff
--- a/lib/spotify.functions.ts
+++ b/lib/spotify.functions.ts
@@ -5,3 +5,14 @@ import { getNowPlaying } from "@/lib/spotify.server";
 export const getSpotifySong = createServerFn({ method: "GET" }).handler(
   async () => await getNowPlaying()
 );
+
+/** Never rejects: a failed request hides the song instead of replacing the page with an error. */
+export const loadSpotifySong = async () => {
+  try {
+    return await getSpotifySong();
+  } catch (error) {
+    console.error("Failed to load Spotify song:", error);
+
+    return null;
+  }
+};
--- a/lib/views.functions.ts
+++ b/lib/views.functions.ts
@@ -1,12 +1,26 @@
 import { createServerFn } from "@tanstack/react-start";
 import { z } from "zod";

+import type { ViewCounts } from "@/lib/view-counts";
 import { viewCounts } from "@/lib/views.server";

 export const getViewCounts = createServerFn({ method: "GET" }).handler(
   async () => await viewCounts.all()
 );

+/** Never rejects: a failed request drops the counts instead of replacing the page with an error. */
+export const loadViewCounts = async () => {
+  try {
+    return await getViewCounts();
+  } catch (error) {
+    console.error("Failed to load view counts:", error);
+
+    const noCounts: ViewCounts = {};
+
+    return noCounts;
+  }
+};
+
 export const incrementView = createServerFn({ method: "POST" })
   .validator(z.object({ slug: z.string().min(1).max(100) }))
   .handler(async ({ data }) => {
```

**Verify**: `pnpm typecheck` → exit 0

### Step 2: Use them in the routes

```diff
--- a/src/routes/index.tsx
+++ b/src/routes/index.tsx
@@ -7,7 +7,7 @@ import { SocialLinks } from "@/components/social-links";
 import { WorkExperience } from "@/components/work";
 import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";
 import { createPageHead, serializeJsonLd } from "@/lib/metadata";
-import { getViewCounts } from "@/lib/views.functions";
+import { loadViewCounts } from "@/lib/views.functions";
 import { writing } from "@/lib/writing";

 const featuredPosts = writing.posts.filter((post) => post.featured);
@@ -78,7 +78,7 @@ const Home = () => {
 };

 export const Route = createFileRoute("/")({
-  loader: () => ({ viewCounts: getViewCounts() }),
+  loader: () => ({ viewCounts: loadViewCounts() }),
   head: () =>
     createPageHead({
       description:
--- a/src/routes/writing/$slug.tsx
+++ b/src/routes/writing/$slug.tsx
@@ -6,7 +6,7 @@ import { Views } from "@/components/views";
 import { assertFound } from "@/lib/found";
 import { preloadMdx } from "@/lib/mdx-modules";
 import { cn, formatDate } from "@/lib/utils";
-import { getViewCounts, incrementView } from "@/lib/views.functions";
+import { incrementView, loadViewCounts } from "@/lib/views.functions";
 import { postHead, postJsonLd, writing } from "@/lib/writing";

 const recordView = async (slug: string) => {
@@ -82,7 +82,7 @@ export const Route = createFileRoute("/writing/$slug")({

     assertFound(post);

-    const viewCounts = getViewCounts();
+    const viewCounts = loadViewCounts();
     await preloadMdx(post.mdxPath);

     return { post, viewCounts };
--- a/src/routes/writing/index.tsx
+++ b/src/routes/writing/index.tsx
@@ -4,7 +4,7 @@ import { PageTitle } from "@/components/page-title";
 import { Views } from "@/components/views";
 import { createPageHead } from "@/lib/metadata";
 import { formatDate } from "@/lib/utils";
-import { getViewCounts } from "@/lib/views.functions";
+import { loadViewCounts } from "@/lib/views.functions";
 import { writing } from "@/lib/writing";

 const BlogPage = () => {
@@ -61,7 +61,7 @@ const BlogPage = () => {
 };

 export const Route = createFileRoute("/writing/")({
-  loader: () => ({ viewCounts: getViewCounts() }),
+  loader: () => ({ viewCounts: loadViewCounts() }),
   head: () =>
     createPageHead({
       description:
```

In `src/routes/__root.tsx`, import `loadSpotifySong` instead of `getSpotifySong` from `@/lib/spotify.functions`, and change the loader to:

```tsx
  loader: () => ({ song: loadSpotifySong(), year: new Date().getFullYear() }),
```

**Verify**: `git grep -nE "getSpotifySong|getViewCounts" -- src` → no output

### Step 3: Add the error page

`components/error-page.tsx` (create):

```tsx
/** A full reload also recovers tabs whose code chunks a newer deploy removed. */
export const ErrorPage = () => (
  <div className="flex flex-col items-center justify-center" role="alert">
    <span className="text-muted-foreground text-lg font-medium">
      Something went wrong
    </span>
    <p className="text-muted-foreground mt-2 text-sm">
      This page couldn&apos;t load. Reloading usually fixes it.
    </p>
    <button
      className="ring-offset-background focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 mt-6 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
      onClick={() => {
        window.location.reload();
      }}
      type="button"
    >
      Reload page
    </button>
  </div>
);
```

```diff
--- a/src/router.tsx
+++ b/src/router.tsx
@@ -1,9 +1,12 @@
 import { createRouter } from "@tanstack/react-router";

+import { ErrorPage } from "@/components/error-page";
+
 import { routeTree } from "./routeTree.gen";

 export const getRouter = () =>
   createRouter({
+    defaultErrorComponent: ErrorPage,
     defaultPreload: "intent",
     routeTree,
     scrollRestoration: true,
```

**Verify**: `pnpm check && pnpm typecheck` → exit 0

### Step 4: Reproduce both failures in a browser

Start the production build in the background, and stop it when the step is done:

```bash
pnpm build
pnpm exec vite preview --port 4173 --strictPort &
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
```

The preview logs `no such table: VIEWS` because its local D1 is empty. That is expected.

Create a temporary `probe.mjs` in the repo root. It needs Google Chrome installed.

```js
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });

const run = async (label, pattern, selector) => {
  const page = await browser.newPage();
  await page.goto("http://localhost:4173/about", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await page.route(pattern, (route) =>
    route.request().method() === "GET" ? route.abort() : route.continue()
  );
  await page.locator(selector).first().click();
  await page.waitForTimeout(2000);
  const main = await page.locator("main").innerText();
  console.log(
    label,
    "| nav:",
    await page.locator("nav").count(),
    "|",
    main.slice(0, 60)
  );

  if (label === "chunk") {
    await page.unroute(pattern);
    await page.getByRole("button", { name: "Reload page" }).click();
    await page.waitForTimeout(2000);
    console.log("after reload:", await page.locator("h1").innerText());
  }

  await page.close();
};

await run("request", /_serverFn/, 'nav a[href="/writing"]');
await run(
  "chunk",
  /assets\/i-already/,
  'a[href="/writing/i-already-lost-this-once"]'
);
await browser.close();
```

**Verify**: `node probe.mjs` → prints these three results:

- `request | nav: 1 | Thoughts. Tools. Leadership.` and the start of the page text
- `chunk | nav: 1 | Something went wrong` and the start of the message
- `after reload: I Already Lost This Once`

Then delete `probe.mjs` and stop the preview.

## Test plan

The behaviour depends on a real browser, a router and a failed network request, so step 4 is the regression check. The repo has no browser suite in CI to add it to.

## Done criteria

All must hold:

- [ ] `git grep -nE "getSpotifySong|getViewCounts" -- src` prints nothing
- [ ] `node probe.mjs` printed the three expected results, and `probe.mjs` is deleted
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- `nav: 0` appears in the probe after step 3. That means the error still reaches the root.

## Maintenance notes

- Any new promise passed to `<Await>` needs the same treatment, or its failure replaces the route content with the error page.
- Reviewer: check that `loadViewCounts` and `loadSpotifySong` still call the server functions, not the `.server.ts` modules.
