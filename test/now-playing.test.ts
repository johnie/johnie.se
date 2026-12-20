import { sql } from "drizzle-orm";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { createEdgeCache } from "@/lib/edge-cache";
import { createNowPlaying } from "@/lib/now-playing";
import { createSongLog } from "@/lib/song-log";
import type { SongLog } from "@/lib/song-log";
import type {
  SpotifyCurrentlyPlayingResponse,
  SpotifyPlayer,
} from "@/lib/spotify-types";
import {
  createLocalDatabase,
  createMemoryCacheStore,
} from "@/test/helpers/local-runtime";
import type { LocalDatabase } from "@/test/helpers/local-runtime";

const GET_LUCKY = {
  album: "RAM",
  artist: "Daft Punk, Pharrell",
  songUrl: "https://open.spotify.com/track/get-lucky",
  title: "Get Lucky",
};

const playback = ({
  isPlaying = true,
  type = "track",
  title = "Get Lucky",
  songUrl = GET_LUCKY.songUrl,
} = {}) =>
  ({
    currently_playing_type: type,
    is_playing: isPlaying,
    item: {
      album: {
        artists: [{ name: "Daft Punk" }, { name: "Pharrell" }],
        name: "RAM",
      },
      external_urls: { spotify: songUrl },
      name: title,
    },
  }) satisfies SpotifyCurrentlyPlayingResponse;

const playerReturning = (state: SpotifyCurrentlyPlayingResponse | null) =>
  ({
    currentlyPlaying: async () => await Promise.resolve(state),
  }) satisfies SpotifyPlayer;

const failingPlayer: SpotifyPlayer = {
  currentlyPlaying: async () =>
    await Promise.reject(new Error("Spotify is down")),
};

const nowPlaying = (
  player: SpotifyPlayer,
  songLog: SongLog,
  now?: () => number
) =>
  createNowPlaying({
    cache: createEdgeCache(createMemoryCacheStore(now)),
    player,
    songLog,
  });

describe("Now playing", () => {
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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const localSongLog = () => ({
    db: database.db,
    songLog: createSongLog(database.db),
  });

  it("shows the playing track and records it in the Song log", async () => {
    const { songLog } = localSongLog();

    await expect(
      nowPlaying(playerReturning(playback()), songLog)()
    ).resolves.toStrictEqual({ ...GET_LUCKY, isPlaying: true });
    await expect(songLog.latest()).resolves.toStrictEqual(GET_LUCKY);
  });

  it("shows live playback without a database and has no history to fall back to", async () => {
    const songLog = createSongLog(undefined);

    await expect(
      nowPlaying(playerReturning(playback()), songLog)()
    ).resolves.toStrictEqual({ ...GET_LUCKY, isPlaying: true });
    await expect(
      nowPlaying(playerReturning(null), songLog)()
    ).resolves.toBeNull();
  });

  it.each([
    ["nothing is reported", null],
    ["playback is paused", playback({ isPlaying: false })],
    ["a podcast is playing", playback({ type: "episode" })],
    [
      "the reported track is missing",
      { currently_playing_type: "track", is_playing: true },
    ],
  ])("falls back to the last recorded song when %s", async (_case, stopped) => {
    const { songLog } = localSongLog();

    await songLog.record(GET_LUCKY);

    await expect(
      nowPlaying(playerReturning(stopped), songLog)()
    ).resolves.toStrictEqual({ ...GET_LUCKY, isPlaying: false });
  });

  it("falls back to the Song log when Spotify fails", async () => {
    const consoleError = vi.spyOn(console, "error");
    const { songLog } = localSongLog();

    await songLog.record(GET_LUCKY);

    await expect(nowPlaying(failingPlayer, songLog)()).resolves.toStrictEqual({
      ...GET_LUCKY,
      isPlaying: false,
    });
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to get Spotify playback:",
      expect.any(Error)
    );
  });

  it("shows nothing when nothing is playing and nothing was logged", async () => {
    const { songLog } = localSongLog();

    await expect(
      nowPlaying(playerReturning(null), songLog)()
    ).resolves.toBeNull();
  });

  it("still shows the playing track when recording to the Song log fails", async () => {
    const consoleError = vi.spyOn(console, "error");
    const { db, songLog } = localSongLog();

    await db.run(sql`DROP TABLE "SPOTIFY"`);

    await expect(
      nowPlaying(playerReturning(playback()), songLog)()
    ).resolves.toStrictEqual({ ...GET_LUCKY, isPlaying: true });
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to log song to database:",
      expect.any(Error)
    );
  });

  it("shows nothing when the Song log cannot be read", async () => {
    const consoleError = vi.spyOn(console, "error");
    const { db, songLog } = localSongLog();

    await db.run(sql`DROP TABLE "SPOTIFY"`);

    await expect(
      nowPlaying(playerReturning(null), songLog)()
    ).resolves.toBeNull();
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to get latest Spotify song:",
      expect.any(Error)
    );
  });

  it("keeps displaying the cached track until the cache entry expires", async () => {
    const { songLog } = localSongLog();
    let now = 0;
    let state = playback();

    const current = nowPlaying(
      { currentlyPlaying: async () => await Promise.resolve(state) },
      songLog,
      () => now
    );

    await expect(current()).resolves.toStrictEqual({
      ...GET_LUCKY,
      isPlaying: true,
    });

    const nextSong = {
      ...GET_LUCKY,
      songUrl: "https://open.spotify.com/track/lose-yourself-to-dance",
      title: "Lose Yourself to Dance",
    };

    state = playback(nextSong);
    now = 59_999;

    await expect(current()).resolves.toStrictEqual({
      ...GET_LUCKY,
      isPlaying: true,
    });

    now = 60_000;

    await expect(current()).resolves.toStrictEqual({
      ...nextSong,
      isPlaying: true,
    });
  });
});
