# Plan 010: Remove unused files and correct the setup docs

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'lib/redirects.ts' 'public/allaraknas.png' 'public/alcocheck.png' 'public/bambuser.png' 'public/cloudnine.png' 'public/crip.png' 'public/dold.png' 'public/mrgreen.png' 'public/symbio.png' 'public/opengraph-image.jpg' 'public/images/johnie.jpg' 'public/images/johnie-omni.jpg' 'public/images/writing/communication.jpg' 'public/images/writing/swe.png' 'public/images/writing/the-deteriorating-developer.jpg' 'public/images/writing/the-deteriorating-developer.png' 'themes/' '.github/hooks/ultracite.json' 'src/styles/globals.css' 'AGENTS.md' '.gitignore' '.dev.vars.example' 'README.md'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P3
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none. Plan 002 first is recommended
- **Category**: tech-debt
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

About 2.4 MB of files in the repo are unused: old image versions, two editor themes, styles for a library that was replaced, and a hook that calls a flag that no longer exists. The docs also name the wrong build directory. Separately, the repo is public, but `.gitignore` does not cover a plain `.env` file. On the owner's laptop only a personal global rule protects it.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

Nothing in the repo refers to these files by name (`PERF.md` is history and was not counted):

- `public/allaraknas.png`
- `public/alcocheck.png`
- `public/bambuser.png`
- `public/cloudnine.png`
- `public/crip.png`
- `public/dold.png`
- `public/mrgreen.png`
- `public/symbio.png`
- `public/opengraph-image.jpg`
- `public/images/johnie.jpg`
- `public/images/johnie-omni.jpg`
- `public/images/writing/communication.jpg`
- `public/images/writing/swe.png`
- `public/images/writing/the-deteriorating-developer.jpg`
- `public/images/writing/the-deteriorating-developer.png`
- `themes/will.json` and `themes/moonlight-ii.json`. `vite.config.ts` uses Shiki's built-in `vesper` theme.
- `.github/hooks/ultracite.json`. It runs `pnpm run fix --skip=correctness/noUnusedImports`, which fails with `no such flag: --skip`.

Also:

- `src/styles/globals.css:326-348` styles `[data-rehype-pretty-code-*]`. The site uses `@shikijs/rehype`, which does not produce those attributes.
- `AGENTS.md:8` says `pnpm build` writes to `dist/`, and `AGENTS.md:55` lists `dist/` as generated. The build now writes to `.cloudflare/output/`. `CLAUDE.md` and `.github/copilot-instructions.md` are symlinks to `AGENTS.md`.
- `.gitignore` has `.env*.local`, but no rule for `.env`. It already allows `.env.example` and `.dev.vars.example`, but neither file exists.
- `lib/redirects.ts` maps old paths to new ones. The repo rule is to add a redirect when a published URL is removed. A request for a missing static file reaches the Worker, so these redirects work for images too.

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
| Design lock | `URL=http://localhost:4173 pnpm exec playwright test design-lock.test.ts` (macOS only, needs a running preview) | 12 passed |

## Scope

**In scope** (the only files you may change, besides your row in `plans/README.md`):

- `lib/redirects.ts`
- `public/allaraknas.png`
- `public/alcocheck.png`
- `public/bambuser.png`
- `public/cloudnine.png`
- `public/crip.png`
- `public/dold.png`
- `public/mrgreen.png`
- `public/symbio.png`
- `public/opengraph-image.jpg`
- `public/images/johnie.jpg`
- `public/images/johnie-omni.jpg`
- `public/images/writing/communication.jpg`
- `public/images/writing/swe.png`
- `public/images/writing/the-deteriorating-developer.jpg`
- `public/images/writing/the-deteriorating-developer.png`
- `themes/`
- `.github/hooks/ultracite.json`
- `src/styles/globals.css`
- `AGENTS.md`
- `.gitignore`
- `.dev.vars.example`
- `README.md`

**Out of scope**:

- `public/keybase.txt`. Nothing links to it, but it is a public identity proof.
- `public/images/writing/vault.png`, `public/images/writing/instapaper.png` and `public/images/johnie-hjelm-headshot.png`. They are in use.
- `CLAUDE.md` and `.github/copilot-instructions.md`. Edit `AGENTS.md`, not the symlinks.
- Real `.env` and `.dev.vars` files. Do not open, copy or delete them.

## Git workflow

- Branch: `chore/remove-dead-files`
- Commit message: `chore: remove unused files and correct setup docs`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Confirm that the files are still unused

```bash
for f in allaraknas.png alcocheck.png bambuser.png cloudnine.png crip.png dold.png mrgreen.png symbio.png opengraph-image.jpg johnie.jpg johnie-omni.jpg communication.jpg swe.png the-deteriorating-developer.jpg the-deteriorating-developer.png will.json moonlight-ii.json; do git grep -n -w -F "$f" -- ':!PERF.md' ':!plans'; done
```

**Verify**: no output

### Step 2: Redirect the public files, then delete everything on the list

```diff
--- a/lib/redirects.ts
+++ b/lib/redirects.ts
@@ -1,4 +1,25 @@
 export const REDIRECTS: ReadonlyMap<string, string> = new Map([
   ["/ai", "/writing/ai-manifesto"],
   ["/skills", "https://skills.johnie.se"],
+  ["/allaraknas.png", "/allaraknas.svg"],
+  ["/alcocheck.png", "/alcocheck.svg"],
+  ["/bambuser.png", "/bambuser.svg"],
+  ["/cloudnine.png", "/cloudnine.svg"],
+  ["/crip.png", "/crip.svg"],
+  ["/dold.png", "/dold.svg"],
+  ["/images/johnie-omni.jpg", "/images/johnie-hjelm-headshot.webp"],
+  ["/images/johnie.jpg", "/images/johnie-hjelm-headshot.webp"],
+  ["/images/writing/communication.jpg", "/images/writing/communication.webp"],
+  ["/images/writing/swe.png", "/images/writing/swe.webp"],
+  [
+    "/images/writing/the-deteriorating-developer.jpg",
+    "/images/writing/the-deteriorating-developer.webp",
+  ],
+  [
+    "/images/writing/the-deteriorating-developer.png",
+    "/images/writing/the-deteriorating-developer.webp",
+  ],
+  ["/mrgreen.png", "/mrgreen.svg"],
+  ["/opengraph-image.jpg", "/og"],
+  ["/symbio.png", "/symbio.svg"],
 ]);
```

Delete the 15 `public/` files, the `themes/` directory and `.github/hooks/ultracite.json` with `git rm`.

**Verify**: `git status --short | grep -c "^D"` → `18`

### Step 3: Remove the unused styles

In `src/styles/globals.css`, delete from `[data-rehype-pretty-code-fragment] code {` to the end of the file. The file must then end with the `.leadertext > p:first-of-type` rule.

**Verify**: `grep -c "rehype-pretty-code" src/styles/globals.css` → `0`

### Step 4: Correct the docs and ignore rules

- `AGENTS.md:8`: change `` production build to `dist/` `` to `` production build to `.cloudflare/output/` ``.
- `AGENTS.md:55`: change `` `.content-collections/`, `.cloudflare/`, `dist/` - generated `` to `` `.content-collections/`, `.cloudflare/` - generated ``.
- `.gitignore`: change `.env*.local` to `.env*`. The existing `!.env.example` line comes later in the file and still applies.
- Create `.dev.vars.example` with names only, never values:

```bash
SPOTIFY_API_CLIENT_ID=
SPOTIFY_API_CLIENT_SECRET=
SPOTIFY_API_REFRESH_TOKEN=
```

- `README.md`: replace the last paragraph with: ``Copy `.dev.vars.example` to `.dev.vars` and fill in your local Spotify credentials. Keep production credentials in the Worker's Variables and Secrets settings.``

**Verify**: `git check-ignore -v .env | grep -c "^.gitignore"` → `1`, and `git check-ignore .dev.vars.example` → no output

### Step 5: Check the site

Start the production build in the background, and stop it when the step is done:

```bash
pnpm build
pnpm exec vite preview --port 4173 --strictPort &
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
```

The preview logs `no such table: VIEWS` because its local D1 is empty. That is expected.

**Verify**: `curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:4173/symbio.png` → `308 http://localhost:4173/symbio.svg`

**Verify**: `SEO_BASE_URL=http://localhost:4173 pnpm test:seo` → all pass

**Verify** (macOS): `URL=http://localhost:4173 pnpm exec playwright test design-lock.test.ts` → 12 passed. Stop the preview.

## Test plan

No new tests. The SEO suite and design lock show that nothing visible used the removed files.

## Done criteria

All must hold:

- [ ] Step 1 printed nothing before the deletion
- [ ] `/symbio.png` returns a 308 to `/symbio.svg`
- [ ] The SEO suite passes, and the design lock passes on macOS
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- Step 1 finds a reference to any file on the list.
- The design lock shows a difference. Do not update the snapshots.

## Maintenance notes

- The search covers this repo only. Another site could link directly to an old image, which is why each one gets a redirect.
- **Operator**: ignored local files (`.env`, `.dev.vars`, `.env.vercel.production.local`) still name credentials for Turso, Vercel and OpenPanel, which this code no longer uses. Revoke those credentials with each provider, then delete the entries.
