# Plan 008: Count Spotify plays instead of polls

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- 'lib/song-log.ts' 'test/song-log.test.ts'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P3
- **Effort**: S (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

The site records the current song each time its 60-second cache expires, and each record adds 1 to `play_count`. A four-minute song can count as several plays, depending on how many people visit. Nothing displays the number yet, but the stored data is wrong and gets worse every day. Existing counts cannot be corrected.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

`lib/song-log.ts:39-48`:

```ts
await db
  .insert(spotify)
  .values(song)
  .onConflictDoUpdate({
    set: {
      lastPlayedAt: sql`(CURRENT_TIMESTAMP)`,
      playCount: sql`${spotify.playCount} + 1`,
    },
    target: spotify.songUrl,
  });
```

`lib/now-playing.ts:10` sets the 60-second cache. `last_played_at` is UTC text written by SQLite's `CURRENT_TIMESTAMP`, the same format that `datetime('now', ...)` returns, so the two compare correctly.

The new rule: a record adds a play only if the song was last seen at least 10 minutes ago.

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

- `lib/song-log.ts`
- `test/song-log.test.ts`

**Out of scope**:

- `lib/db/schema.ts` and any `db:*` command.
- Existing `play_count` values. Resetting them is the owner's decision.
- Showing play counts on the site.

## Git workflow

- Branch: `fix/play-count`
- Commit message: `fix(spotify): count plays instead of polls`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Add the failing test

`test/song-log.test.ts` (create):

```ts
import { sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { spotify } from "@/lib/db/schema";
import { createSongLog } from "@/lib/song-log";
import { createLocalDatabase } from "@/test/helpers/local-runtime";
import type { LocalDatabase } from "@/test/helpers/local-runtime";

const SONG = {
  album: "RAM",
  artist: "Daft Punk",
  songUrl: "https://open.spotify.com/track/get-lucky",
  title: "Get Lucky",
};

describe("Song log play count", () => {
  let database: LocalDatabase;

  beforeAll(async () => {
    database = await createLocalDatabase();

    return async () => {
      await database.dispose();
    };
  });

  beforeEach(async () => {
    await database.reset();
  });

  it.each([
    { elapsed: "-1 minutes", expected: 1, name: "a repeated poll" },
    { elapsed: "-11 minutes", expected: 2, name: "a later play" },
  ])("counts $name as $expected in total", async ({ elapsed, expected }) => {
    const { db } = database;
    const songLog = createSongLog(db);

    await songLog.record(SONG);
    await db
      .update(spotify)
      .set({ lastPlayedAt: sql`datetime('now', ${elapsed})` });
    await songLog.record(SONG);

    const [row] = await db
      .select({
        isFresh: sql<number>`${spotify.lastPlayedAt} > datetime('now', '-30 seconds')`,
        playCount: spotify.playCount,
      })
      .from(spotify);

    expect(row).toStrictEqual({ isFresh: 1, playCount: expected });
  });
});
```

**Verify**: `pnpm test test/song-log.test.ts` → `a repeated poll` fails with a count of 2, and `a later play` passes

### Step 2: Count a play only after a gap

```diff
--- a/lib/song-log.ts
+++ b/lib/song-log.ts
@@ -11,6 +11,8 @@ export interface SongLog {
   record: (song: Song) => Promise<void>;
 }

+const SAME_PLAY_WINDOW = "-10 minutes";
+
 export const createSongLog = (db: Database | undefined) => {
   const songLog: SongLog = {
     latest: async () => {
@@ -42,7 +44,7 @@ export const createSongLog = (db: Database | undefined) => {
         .onConflictDoUpdate({
           set: {
             lastPlayedAt: sql`(CURRENT_TIMESTAMP)`,
-            playCount: sql`${spotify.playCount} + 1`,
+            playCount: sql`CASE WHEN ${spotify.lastPlayedAt} <= datetime('now', ${SAME_PLAY_WINDOW}) THEN ${spotify.playCount} + 1 ELSE ${spotify.playCount} END`,
           },
           target: spotify.songUrl,
         });
```

Keep this as one SQL statement. Reading the row first would let two simultaneous requests both add a play.

**Verify**: `pnpm test test/song-log.test.ts test/now-playing.test.ts` → all pass

## Test plan

`test/song-log.test.ts` covers a repeated poll and a later play, and checks that `last_played_at` is refreshed both times.

## Done criteria

All must hold:

- [ ] `pnpm test test/song-log.test.ts` passes
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- Something in the repo already displays or depends on `playCount`.

## Maintenance notes

- The number stays an estimate. Songs are recorded only while someone visits the site. A song repeated without a 10-minute gap counts once, and a long track with a 10-minute gap between visits can count twice.
- Counts from before this change are inflated. A future listening-history page should not mix them with new ones.
