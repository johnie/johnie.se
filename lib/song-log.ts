import { desc, sql } from "drizzle-orm";

import type { Database } from "@/lib/db/database";
import { spotify } from "@/lib/db/schema";
import type { SongData } from "@/lib/spotify-types";

export type Song = Omit<SongData, "isPlaying">;

export interface SongLog {
  latest: () => Promise<Song | null>;
  record: (song: Song) => Promise<void>;
}

const SAME_PLAY_WINDOW = "-10 minutes";

export const createSongLog = (db: Database | undefined) => {
  const songLog: SongLog = {
    latest: async () => {
      if (!db) {
        return null;
      }

      const [song] = await db
        .select({
          album: spotify.album,
          artist: spotify.artist,
          songUrl: spotify.songUrl,
          title: spotify.title,
        })
        .from(spotify)
        .orderBy(desc(spotify.lastPlayedAt))
        .limit(1);

      return song ?? null;
    },
    record: async (song) => {
      if (!db) {
        return;
      }

      await db
        .insert(spotify)
        .values(song)
        .onConflictDoUpdate({
          set: {
            lastPlayedAt: sql`(CURRENT_TIMESTAMP)`,
            playCount: sql`CASE WHEN ${spotify.lastPlayedAt} <= datetime('now', ${SAME_PLAY_WINDOW}) THEN ${spotify.playCount} + 1 ELSE ${spotify.playCount} END`,
          },
          target: spotify.songUrl,
        });
    },
  };

  return songLog;
};
