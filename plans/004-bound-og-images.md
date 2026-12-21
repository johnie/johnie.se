# Plan 004: Limit share-image titles and cache the rendered images

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'lib/og-title.ts' 'lib/og.server.tsx' 'test/og-title.test.ts' 'test/seo.test.mjs'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

`/og?title=...` draws a 1920x1080 image from any title of any length. In one test on the live site, a 300-word title returned a 503 after 5.5 seconds, probably from the Worker's resource limit. Anyone can trigger that work.

The images are not cached at the edge either. Three identical live requests took 0.6 to 1.7 seconds and returned no `cf-cache-status`, so each one was rendered again.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

`lib/og.server.tsx:40-55` reads the title and renders without a limit or a cache lookup:

```tsx
export const renderOgImage = async (request: Request) => {
  try {
    const [fontData, background] = await Promise.all([
      loadFont(request.url),
      loadBackground(request.url),
    ]);

    const { searchParams } = new URL(request.url);
    const requestedTitle = searchParams.get("title");

    const postTitle =
      requestedTitle === null || requestedTitle === ""
        ? SITE_NAME
        : requestedTitle;

    return await ImageResponse.async(
```

- `lib/metadata.ts:3` builds these URLs from page and post titles.
- `lib/edge-cache.ts` is the repo's existing use of the Workers Cache API. It stores JSON only, so this plan opens its own cache.
- `lib/og.server.tsx` imports `cloudflare:workers`, which the unit tests cannot load. That is why the title logic goes in its own file.

Repo conventions that apply:

- Ultracite lint is strict. It rejects explicit return types on functions, and most comments. Allowed comments are TSDoc on exports and single-line `WARNING:` comments. Use the code below as written; it passes.
- Never edit generated files: `src/routeTree.gen.ts`, `.content-collections/`, `.cloudflare/`.
- Do not run `tsc` directly. `pnpm typecheck` generates the types it needs.

## Commands you will need

| Purpose | Command | Expected on success |
| --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | exit 0 |
| Auto-fix | `pnpm fix` | exit 0 |
| Lint | `pnpm check` | exit 0 |
| Typecheck | `pnpm typecheck` | exit 0 |
| Unit tests | `pnpm test` | all pass |
| Build | `pnpm build` | exit 0 |
| SEO tests | `SEO_BASE_URL=http://localhost:4173 pnpm test:seo` (needs a running preview) | all pass |

## Scope

**In scope** (the only files you may change, besides your row in `plans/README.md`):

- `lib/og-title.ts`
- `lib/og.server.tsx`
- `test/og-title.test.ts`
- `test/seo.test.mjs`

**Out of scope**:

- The image design, font and dimensions.
- The `/og` URL format. Shared links already use it.
- `lib/edge-cache.ts`.

## Git workflow

- Branch: `fix/og-limits`
- Commit message: `fix(og): limit title length and cache rendered images`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Add the title helper and its tests

`lib/og-title.ts` (create):

```ts
import { SITE_NAME } from "@/lib/constants";

const MAX_TITLE_LENGTH = 120;

/** The title to draw on a share image; `requested` comes straight from the query string. */
export const ogTitle = (requested: string | null) => {
  const title = requested?.trim() ?? "";

  if (title === "") {
    return SITE_NAME;
  }

  return title.length > MAX_TITLE_LENGTH
    ? `${title.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`
    : title;
};
```

`test/og-title.test.ts` (create):

```ts
import { allPages, allPosts } from "content-collections";
import { describe, expect, it } from "vitest";

import { ogTitle } from "@/lib/og-title";

describe(ogTitle, () => {
  it.each([null, "", "   "])("falls back to the site name for %j", (title) => {
    expect(ogTitle(title)).toBe("Johnie Hjelm");
  });

  it("shortens a title that is too long to draw", () => {
    const title = ogTitle("word ".repeat(300));

    expect(title.length).toBeLessThanOrEqual(120);
    expect(title).toMatch(/word…$/u);
  });

  it.each([...allPosts, ...allPages].map(({ title }) => title))(
    "draws the authored title %j in full",
    (title) => {
      expect(ogTitle(title)).toBe(title);
    }
  );
});
```

The last test guards every authored title, so a new post with a title over 120 characters fails here instead of being cut off silently.

**Verify**: `pnpm test test/og-title.test.ts` → all pass

### Step 2: Use the helper and cache the image

```diff
--- a/lib/og.server.tsx
+++ b/lib/og.server.tsx
@@ -3,7 +3,9 @@ import { Buffer } from "node:buffer";
 import { ImageResponse } from "@cf-wasm/og/workerd";
 import { env } from "cloudflare:workers";

-import { SITE_NAME } from "@/lib/constants";
+import { ogTitle } from "@/lib/og-title";
+
+const CACHE_NAME = "johnie-se-og";

 const cachedAsset = <T,>(path: string, decode: (data: ArrayBuffer) => T) => {
   let pending: Promise<T> | undefined;
@@ -37,22 +39,40 @@ const loadBackground = cachedAsset(
   (data) => `data:image/png;base64,${Buffer.from(data).toString("base64")}`
 );

+const openCache = async () => {
+  try {
+    return await caches.open(CACHE_NAME);
+  } catch (error) {
+    console.error("OG image cache unavailable:", error);
+
+    return null;
+  }
+};
+
 export const renderOgImage = async (request: Request) => {
+  const title = ogTitle(new URL(request.url).searchParams.get("title"));
+
+  // WARNING: Cached images outlive deploys; bump the version when the design changes.
+  const cacheKey = new Request(
+    `https://cache.johnie.se/og/v1?title=${encodeURIComponent(title)}`
+  );
+
   try {
+    const cache = await openCache();
+    const hit = await cache?.match(cacheKey);
+
+    if (hit) {
+      const withMutableHeaders = new Response(hit.body, hit);
+
+      return withMutableHeaders;
+    }
+
     const [fontData, background] = await Promise.all([
       loadFont(request.url),
       loadBackground(request.url),
     ]);

-    const { searchParams } = new URL(request.url);
-    const requestedTitle = searchParams.get("title");
-
-    const postTitle =
-      requestedTitle === null || requestedTitle === ""
-        ? SITE_NAME
-        : requestedTitle;
-
-    return await ImageResponse.async(
+    const image = await ImageResponse.async(
       <div
         style={{
           alignItems: "flex-start",
@@ -82,18 +102,22 @@ export const renderOgImage = async (request: Request) => {
             whiteSpace: "pre-wrap",
           }}
         >
-          {postTitle}
+          {title}
         </div>
       </div>,
       {
         fonts: [{ data: fontData, name: "Inter", style: "normal" }],
         headers: {
           "Cache-Control": "public, immutable, no-transform, max-age=31536000",
         },
         height: 1080,
         width: 1920,
       }
     );
+
+    await cache?.put(cacheKey, image.clone());
+
+    return image;
   } catch (error) {
     console.error("Failed to generate OG image:", error);

```

The copy named `withMutableHeaders` is needed: cached responses have read-only headers, and the middleware in `src/start.ts` adds security headers to every response.

**Verify**: `pnpm typecheck && pnpm check` → exit 0

### Step 3: Cover the route in the SEO suite

```diff
--- a/test/seo.test.mjs
+++ b/test/seo.test.mjs
@@ -307,6 +307,12 @@ describe("SEO", () => {
     assert.match(body, /Allow: \/(?:\r?\n|$)/u);
   });

+  it("draws a share image for an overlong title", async () => {
+    const response = await fetchPage(`/og?title=${"word%20".repeat(300)}`);
+    assert.strictEqual(response.status, 200);
+    assert.strictEqual(response.headers.get("content-type"), "image/png");
+  });
+
   it("removed TIL sitemap entries remain genuine 404s", async () => {
     const response = await fetchPage("/til/undici");
     assert.strictEqual(response.status, 404);
```

Start the production build in the background, and stop it when the step is done:

```bash
pnpm build
pnpm exec vite preview --port 4173 --strictPort &
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
```

The preview logs `no such table: VIEWS` because its local D1 is empty. That is expected.

**Verify**: `SEO_BASE_URL=http://localhost:4173 pnpm test:seo` → all pass

### Step 4: Check the cache

```bash
for i in 1 2; do curl -s -o /dev/null -w "%{http_code} %{time_total}s\n" "http://localhost:4173/og?title=Fresh"; done
```

**Verify**: both lines start with `200`, and the second is much faster (0.29s and 0.006s when this was planned). Stop the preview.

## Test plan

`test/og-title.test.ts` covers empty, overlong and all authored titles. The new SEO test covers the route with an overlong title.

## Done criteria

All must hold:

- [ ] `pnpm test test/og-title.test.ts` passes
- [ ] `pnpm test:seo` passes against the preview, including the overlong title
- [ ] The second request in step 4 is faster than the first
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- An authored title is longer than 120 characters.
- Step 4 returns 500 on the second request. That points to the cached response headers.

## Maintenance notes

- Cached images survive deploys. When the design changes, bump `v1` in the cache key.
- The cache is per Cloudflare location, so each location renders a title once.
- This bounds the cost of one request, not the number of requests with different titles. If that is abused, add a Cloudflare rate-limiting rule for `/og`.
