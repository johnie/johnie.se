import { describe, expect, it } from "vitest";

import { findChangelogConflicts, usesItemId } from "@/lib/uses-changelog";

const oct = {
  changes: [
    { from: "VSCode", item: "Zed", type: "swapped" },
    { item: "Linear", type: "removed" },
  ],
  date: "2026-10-25T00:00:00.000Z",
} as const;

const nov = {
  changes: [{ item: "Linear", type: "added" }],
  date: "2026-11-18T00:00:00.000Z",
} as const;

const conflicts = (
  updates: Parameters<typeof findChangelogConflicts>[0],
  listed: string[]
) =>
  findChangelogConflicts(updates, new Set(listed)).map(
    ({ message, update }) => [message, update.date]
  );

describe(findChangelogConflicts, () => {
  it("accepts a log that matches the listed items", () => {
    expect(conflicts([oct], ["Zed", "Bitwarden"])).toStrictEqual([]);
  });

  it("lets a later change win, whatever order the updates come in", () => {
    expect(conflicts([nov, oct], ["Zed", "Linear"])).toStrictEqual([]);
  });

  it.each([
    {
      expected: [
        [
          'Uses changelog adds "Zed" on 2026-10-25, but no uses section lists it',
          oct.date,
        ],
      ],
      listed: [],
      name: "a swapped-in item missing from the page",
    },
    {
      expected: [
        [
          'Uses changelog drops "VSCode" on 2026-10-25, but a uses section still lists it',
          oct.date,
        ],
      ],
      listed: ["Zed", "VSCode"],
      name: "a swapped-out item still on the page",
    },
    {
      expected: [
        [
          'Uses changelog drops "Linear" on 2026-10-25, but a uses section still lists it',
          oct.date,
        ],
      ],
      listed: ["Zed", "Linear"],
      name: "a removed item still on the page",
    },
  ])(
    "reports $name against the update that changed it",
    ({ expected, listed }) => {
      expect(conflicts([oct], listed)).toStrictEqual(expected);
    }
  );
});

describe(usesItemId, () => {
  it.each([
    ['MacBook Pro 16" (M3 Pro)', "macbook-pro-16-m3-pro"],
    ["Raindrop.io", "raindrop-io"],
    ["fal", "fal"],
  ])("turns %s into #%s", (name, id) => {
    expect(usesItemId(name)).toBe(id);
  });
});
