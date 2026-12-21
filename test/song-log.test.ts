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
