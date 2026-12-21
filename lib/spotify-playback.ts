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
