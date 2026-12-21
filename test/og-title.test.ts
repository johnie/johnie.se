import { allPages, allPosts } from "content-collections";
import { describe, expect, it } from "vitest";

import { ogTitle } from "@/lib/og-title";

describe(ogTitle, () => {
  it.each([null, "", "   "])("falls back to the site name for %j", (title) => {
    expect(ogTitle(title)).toBe("Johnie Hjelm");
  });

  it("shortens a title that is too long to draw", () => {
    const title = ogTitle("word ".repeat(300));

    expect(title.length).toBeLessThanOrEqual(120);
    expect(title).toMatch(/word…$/u);
  });

  it.each([...allPosts, ...allPages].map(({ title }) => title))(
    "draws the authored title %j in full",
    (title) => {
      expect(ogTitle(title)).toBe(title);
    }
  );
});
