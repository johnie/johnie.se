import { createServerFn } from "@tanstack/react-start";

import { getNowPlaying } from "@/lib/spotify.server";

export const getSpotifySong = createServerFn({ method: "GET" }).handler(
  async () => await getNowPlaying()
);

/** Never rejects: a failed request hides the song instead of replacing the page with an error. */
export const loadSpotifySong = async () => {
  try {
    return await getSpotifySong();
  } catch (error) {
    console.error("Failed to load Spotify song:", error);

    return null;
  }
};
