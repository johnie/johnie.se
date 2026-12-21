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
