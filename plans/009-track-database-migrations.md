# Plan 009: Track a safe baseline migration in git

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before you move on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's row in `plans/README.md`, unless a reviewer told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 3da1ba0..HEAD -- '.gitignore' 'lib/db/migrations/0000_baseline.sql' 'lib/db/migrations/meta/0000_snapshot.json' 'lib/db/migrations/meta/_journal.json' 'test/migrations.test.ts'` Other plans in `plans/` touch some of the same files. Changes they made are fine if the lines quoted in "Current state" still match. If those lines differ, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M (size of the change: S is a few files, M is several files plus tests or an operator step)
- **Risk**: MED: the files are safe, but the operator step touches production
- **Depends on**: none. Plan 002 first is recommended, so that CI runs the new test
- **Category**: migration
- **Planned at**: commit `3da1ba0`, 2026-12-21

## Why this matters

`.gitignore` excludes the migrations folder, so the database history exists only on the owner's laptop. That copy is also inconsistent. Its journal lists only `0000`, while an unlisted `0001` starts by dropping the `SPOTIFY` table. Adding `0001` to the journal and running `pnpm db:migrate` would delete the listening history.

This plan replaces both files with one baseline generated from the current schema. Every statement uses `IF NOT EXISTS`, so it does nothing to tables that already exist.

## Current state

The repo is a personal site: TanStack Start and React 19 on Cloudflare Workers, TypeScript, pnpm, Node 26. `@/*` resolves to the repo root.

`.gitignore:34` contains the line `migrations`. `drizzle.config.ts` writes to `./lib/db/migrations` and requires two environment variables even for commands that stay offline.

On the owner's laptop, the ignored folder holds `0000_shocking_masked_marvel.sql`, `0001_update_spotify_table.sql` and `meta/`. In a fresh clone or worktree the folder does not exist.

`lib/db/schema.ts` defines two tables, `VIEWS` and `SPOTIFY`. `SPOTIFY` has a unique index on `song_url` and an index `last_played_at_idx`. Neither old file creates `last_played_at_idx`, so production may lack it.

`test/helpers/local-runtime.ts` provides an in-memory D1 built from the schema, for use in tests.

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

- `.gitignore`
- `lib/db/migrations/0000_baseline.sql`
- `lib/db/migrations/meta/0000_snapshot.json`
- `lib/db/migrations/meta/_journal.json`
- `test/migrations.test.ts`

**Out of scope**:

- `lib/db/schema.ts` and `drizzle.config.ts`.
- **Any command that touches the remote database**: `pnpm db:migrate`, `pnpm db:push`, `pnpm db:studio` and `cf d1`. Only the operator runs those.

## Git workflow

- Branch: `chore/track-migrations`
- Commit message: `chore(db): track a baseline migration`
- The pre-commit hook formats staged files. Do not bypass it with `--no-verify`.
- Do not push, open a PR or run `pnpm deploy` unless the operator tells you to.

## Steps

### Step 1: Move the old files aside

If `lib/db/migrations` exists, move it out of the repo. Do not delete it.

```bash
[ ! -d lib/db/migrations ] || mv lib/db/migrations "$HOME/johnie-se-old-migrations"
```

**Verify**: `ls lib/db/migrations` → "No such file or directory"

### Step 2: Track the folder

Delete the line `migrations` from `.gitignore`.

**Verify**: `git check-ignore lib/db/migrations/0000_baseline.sql` → no output

### Step 3: Generate the baseline

`generate` compares local files and does not connect to the database, so placeholder credentials are correct here.

```bash
CLOUDFLARE_ACCOUNT_ID=unused CLOUDFLARE_D1_TOKEN=unused pnpm exec drizzle-kit generate --name baseline
```

**Verify**: `ls lib/db/migrations` → `0000_baseline.sql` and `meta`

### Step 4: Make it safe for the live database

Add `IF NOT EXISTS` to all four statements in `0000_baseline.sql`:

```sql
CREATE TABLE IF NOT EXISTS `SPOTIFY` (
	`album` text NOT NULL,
	`artist` text NOT NULL,
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`last_played_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`play_count` integer DEFAULT 1 NOT NULL,
	`song_url` text NOT NULL,
	`title` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `SPOTIFY_song_url_unique` ON `SPOTIFY` (`song_url`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `last_played_at_idx` ON `SPOTIFY` (`last_played_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `VIEWS` (
	`count` integer DEFAULT 0 NOT NULL,
	`slug` text PRIMARY KEY NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
```

Then run `pnpm fix` to format the generated JSON.

**Verify**: `grep -c "IF NOT EXISTS" lib/db/migrations/0000_baseline.sql` → `4`, and `grep -ci "drop" lib/db/migrations/0000_baseline.sql` → `0`

### Step 5: Test it

`test/migrations.test.ts` (create):

```ts
import { readdir, readFile } from "node:fs/promises";

import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { spotify, views } from "@/lib/db/schema";
import { createLocalDatabase } from "@/test/helpers/local-runtime";
import type { LocalDatabase } from "@/test/helpers/local-runtime";

const MIGRATIONS = new URL("../lib/db/migrations/", import.meta.url);

const readStatements = async () => {
  const names = await readdir(MIGRATIONS);

  const files = await Promise.all(
    names
      .filter((name) => name.endsWith(".sql"))
      .toSorted()
      .map(async (name) => await readFile(new URL(name, MIGRATIONS), "utf-8"))
  );

  return files.flatMap((file) => file.split("--> statement-breakpoint"));
};

describe("Migrations", () => {
  let database: LocalDatabase;

  beforeAll(async () => {
    database = await createLocalDatabase();

    return async () => {
      await database.dispose();
    };
  });

  const migrate = async () => {
    for (const statement of await readStatements()) {
      // oxlint-disable-next-line no-await-in-loop -- Migrations run in order.
      await database.db.run(sql.raw(statement));
    }
  };

  it("keeps existing rows when applied to the live schema", async () => {
    const { db } = database;

    await db.insert(views).values({ count: 7, slug: "a" });
    await db.insert(spotify).values({
      album: "RAM",
      artist: "Daft Punk",
      songUrl: "https://open.spotify.com/track/get-lucky",
      title: "Get Lucky",
    });

    await migrate();

    await expect(db.$count(views)).resolves.toBe(1);
    await expect(db.$count(spotify)).resolves.toBe(1);
  });

  it("creates every table in an empty database", async () => {
    const { db } = database;

    await db.run(sql`DROP TABLE "VIEWS"`);
    await db.run(sql`DROP TABLE "SPOTIFY"`);

    await migrate();

    await expect(db.$count(views)).resolves.toBe(0);
    await expect(db.$count(spotify)).resolves.toBe(0);
  });
});
```

**Verify**: `pnpm test test/migrations.test.ts` → 2 pass

### Step 6: Confirm the schema and baseline agree

Run the command from step 3 again, without `--name baseline`.

**Verify**: prints `No schema changes, nothing to migrate`, and `git status --short lib/db` shows no additional migration file

## Test plan

`test/migrations.test.ts` applies the migrations to an in-memory D1 twice over: once with existing rows, which must survive, and once empty, which must gain both tables.

## Done criteria

All must hold:

- [ ] `pnpm test test/migrations.test.ts` passes
- [ ] `grep -rci "drop table" lib/db/migrations --include="*.sql"` reports 0
- [ ] Step 6 reports no schema changes
- [ ] `pnpm typecheck`, `pnpm check` and `pnpm test` exit 0
- [ ] `git status --short` lists only in-scope files and `plans/README.md`
- [ ] The status row in `plans/README.md` is updated

## STOP conditions

Stop and report if:

- The code quoted in "Current state" does not match the files.
- A verification fails twice after a reasonable fix attempt.
- The fix seems to need an out-of-scope file.
- `drizzle-kit generate` asks an interactive question. It means old files are still in place.
- Any step appears to need real Cloudflare credentials.

## Maintenance notes

- **Operator, before `pnpm db:migrate`**: in the D1 console in the Cloudflare dashboard, run `SELECT name, sql FROM sqlite_master WHERE type IN ('table', 'index')` and compare the result with the baseline. `IF NOT EXISTS` skips a table that exists with different columns, so it would hide a mismatch.
- **Operator**: save a restore point first with `pnpm exec cf d1 time-travel get-bookmark`. Migrating is optional: the site works without it, but future migrations will need the baseline applied first.
- The "existing rows" test assumes migrations match the current schema. A later migration such as `ALTER TABLE ... ADD COLUMN` will need that test to start from the baseline instead.
