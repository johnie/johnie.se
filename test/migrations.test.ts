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
