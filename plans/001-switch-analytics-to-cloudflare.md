# Plan 001: Stop loading scripts from hjelm.cloud and let Cloudflare Web Analytics run

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'src/routes/__root.tsx' 'src/start.ts' 'lib/security-headers.ts' 'PERF.md'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

Every page loads `https://pulse.hjelm.cloud/script.js`, and the Content Security Policy (CSP) allows that host. The domain `hjelm.cloud` has lapsed: on 2026-12-21 its status was `clientHold`, the registrar listed its expiry as 2026-12-02, and the host did not resolve. If the domain is released and someone else registers it, they can run scripts on johnie.se.

The site also has no working analytics. The old script cannot load, and the CSP blocks the beacon that Cloudflare already injects into the live pages. The owner chose Cloudflare Web Analytics as the replacement.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

`src/routes/__root.tsx:130-136`, inside the root route's `head()`:

```tsx
    scripts: [
      {
        src: "https://pulse.hjelm.cloud/script.js",
        defer: true,
        "data-website-id": "12583e8d-e6ac-4653-83f9-a8fd899f03fb",
      },
    ],
```

`src/start.ts:12-15` holds the CSP that the Worker sends. It names the old host in `script-src` and `connect-src`.

`lib/security-headers.ts` is an unused copy of the same header list. Nothing imports it. `PERF.md:68` mentions it by name.

Cloudflare's CSP guidance for an automatically injected beacon needs two things: `script-src` must allow `static.cloudflareinsights.com`, and `connect-src` must include `'self'`, which it already does. No script tag or token belongs in the code.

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

- `src/routes/__root.tsx`
- `src/start.ts`
- `lib/security-headers.ts`
- `PERF.md`

**Out of scope**:

- The other CSP sources, such as the Spotify and Giphy hosts.
- `public/_headers`. Static assets do not carry the CSP.
- Adding a Cloudflare script tag. Cloudflare injects the beacon itself.

## Git workflow

- Branch: `fix/lapsed-analytics-domain`
- Commit message: `fix(security): replace the lapsed analytics host with Cloudflare Web Analytics`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Remove the old script

Delete the whole `scripts: [...]` property quoted above from `src/routes/__root.tsx`. Leave `meta` and `links` as they are.

**Verify**: `git grep -n "pulse.hjelm" -- src/routes` → no output

### Step 2: Update the CSP

```diff
--- a/src/start.ts
+++ b/src/start.ts
@@ -11,7 +11,7 @@ import { REDIRECTS } from "@/lib/redirects";
 const SECURITY_HEADERS = [
   [
     "Content-Security-Policy",
-    "default-src 'self'; script-src 'self' 'unsafe-inline' pulse.hjelm.cloud; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://i.scdn.co https://media0.giphy.com https://johnie.se; media-src 'none'; connect-src 'self' https://pulse.hjelm.cloud https://api.spotify.com https://accounts.spotify.com; font-src 'self' data:;",
+    "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://i.scdn.co https://media0.giphy.com https://johnie.se; media-src 'none'; connect-src 'self' https://api.spotify.com https://accounts.spotify.com; font-src 'self' data:;",
   ],
   ["Referrer-Policy", "origin-when-cross-origin"],
   ["X-Frame-Options", "DENY"],
```

**Verify**: `grep -c "https://static.cloudflareinsights.com" src/start.ts` → `1`

### Step 3: Delete the unused header copy

Delete `lib/security-headers.ts`. In `PERF.md:68`, change `lib/security-headers.ts` to `src/start.ts`.

**Verify**: `git grep -nE "hjelm\.cloud|security-headers" -- ':!plans'` → no output

### Step 4: Check the header the Worker sends

Start the production build in the background, and stop it when the step is done:

```bash
pnpm build
pnpm exec vite preview --port 4173 --strictPort &
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-connrefused http://localhost:4173/robots.txt
```

The preview logs `no such table: VIEWS` because its local D1 is empty. That is expected.

**Verify**: `curl -sI http://localhost:4173/ | grep -i content-security-policy` → contains `https://static.cloudflareinsights.com` and not `hjelm.cloud`

## Test plan

No new unit test: the change is configuration, and step 4 checks the real response header.

## Done criteria

All must hold:

- [ ] `git grep -nE "hjelm\.cloud|security-headers" -- ':!plans'` prints nothing
- [ ] The CSP header check in step 4 passes
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- Something imports `lib/security-headers.ts`.

## Maintenance notes

- **Operator, after deploy**: open johnie.se with DevTools. The beacon from `static.cloudflareinsights.com` should load with no CSP error. Then confirm that visits appear under Web Analytics in the Cloudflare dashboard.
- **Operator**: the live site stays exposed until this is deployed. Renew `hjelm.cloud` if anything else uses it.
- Historical Umami data does not move to Cloudflare. Export it first if you still have access to it.
