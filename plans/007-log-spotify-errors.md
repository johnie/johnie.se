# Plan 007: Log Spotify playback errors instead of treating them as silence

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'lib/spotify-playback.ts' 'lib/spotify.server.ts' 'test/spotify-playback.test.ts'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P3
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

When Spotify answers with 401, 429 or a 5xx, the site treats it as "nothing is playing" and logs nothing. A broken integration then looks the same as a quiet day. Visitors should see no difference after this change, but the Worker logs will show the status code.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

`lib/spotify.server.ts:40-44`:

```ts
if (response.status === 204 || response.status >= 400) {
  return null;
}

return await response.json();
```

`lib/now-playing.ts:56-62` already catches a thrown error, logs `Failed to get Spotify playback:` and falls back to the last played song. So throwing is enough. `lib/spotify-token.ts` handles token errors the same way.

`lib/spotify.server.ts` imports `cloudflare:workers` through `lib/db.server.ts`, which unit tests cannot load. The status handling therefore moves to its own file.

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

- `lib/spotify-playback.ts`
- `lib/spotify.server.ts`
- `test/spotify-playback.test.ts`

**Out of scope**:

- `lib/now-playing.ts` and `lib/spotify-token.ts`. They already behave correctly.
- Retries or alerts.

## Git workflow

- Branch: `fix/spotify-errors`
- Commit message: `fix(spotify): log playback request errors`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Add the reader and its tests

`lib/spotify-playback.ts` (create):

```ts
import type { SpotifyCurrentlyPlayingResponse } from "@/lib/spotify-types";

const NOTHING_PLAYING_STATUS = 204;

/** Resolves to `null` when nothing is playing; throws on an error status so callers can log it. */
export const readPlayback = async (response: Response) => {
  if (response.status === NOTHING_PLAYING_STATUS) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Spotify playback request failed: ${response.status}`);
  }

  const playback: SpotifyCurrentlyPlayingResponse = await response.json();

  return playback;
};
```

`test/spotify-playback.test.ts` (create):

```ts
import { describe, expect, it } from "vitest";

import { readPlayback } from "@/lib/spotify-playback";

describe(readPlayback, () => {
  it("returns null when nothing is playing", async () => {
    await expect(
      readPlayback(new Response(null, { status: 204 }))
    ).resolves.toBeNull();
  });

  it("returns the playback state", async () => {
    await expect(
      readPlayback(Response.json({ is_playing: false }))
    ).resolves.toStrictEqual({ is_playing: false });
  });

  it.each([401, 429, 503])("throws on status %i", async (status) => {
    await expect(readPlayback(new Response(null, { status }))).rejects.toThrow(
      `Spotify playback request failed: ${status}`
    );
  });
});
```

**Verify**: `pnpm test test/spotify-playback.test.ts` → all pass

### Step 2: Use it

```diff
--- a/lib/spotify.server.ts
+++ b/lib/spotify.server.ts
@@ -3,6 +3,7 @@ import { createEdgeCache } from "@/lib/edge-cache";
 import { getServerEnv } from "@/lib/env.server";
 import { createNowPlaying } from "@/lib/now-playing";
 import { createSongLog } from "@/lib/song-log";
+import { readPlayback } from "@/lib/spotify-playback";
 import { requestSpotifyToken } from "@/lib/spotify-token";
 import type { SpotifyPlayer } from "@/lib/spotify-types";

@@ -37,11 +38,7 @@ const spotifyWebApi: SpotifyPlayer = {
       signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
     });

-    if (response.status === 204 || response.status >= 400) {
-      return null;
-    }
-
-    return await response.json();
+    return await readPlayback(response);
   },
 };

```

**Verify**: `pnpm test test/now-playing.test.ts && pnpm typecheck && pnpm check` → exit 0

## Test plan

`test/spotify-playback.test.ts` covers 204, a normal response and three error statuses. `test/now-playing.test.ts` already covers the fallback when the player throws.

## Done criteria

All must hold:

- [ ] `pnpm test test/spotify-playback.test.ts` passes
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- `lib/now-playing.ts` no longer catches errors from `player.currentlyPlaying()`.

## Maintenance notes

- The Spotify refresh token expires about six months after `pnpm spotify:auth` was last run. An expired token is logged as `Spotify token request failed`.
