/** Anchor of the changelog section on /uses; item anchors must not reuse it. */
export const USES_CHANGELOG_ID = "changelog";

const NON_ALPHANUMERIC = /[^a-z0-9]+/gu;
const EDGE_DASHES = /^-+|-+$/gu;

/** In-page anchor for a uses item: `MacBook Pro 16" (M3 Pro)` → `macbook-pro-16-m3-pro`. */
export const usesItemId = (name: string): string =>
  name
    .toLowerCase()
    .replaceAll(NON_ALPHANUMERIC, "-")
    .replaceAll(EDGE_DASHES, "");

interface ChangelogChange {
  /** The item a swap replaced. */
  from?: string;
  item: string;
  type: "added" | "removed" | "swapped";
}

interface ChangelogUpdate {
  changes: readonly ChangelogChange[];
  date: string;
}

export interface ChangelogConflict<T> {
  message: string;
  /** The update holding the item's last change. */
  update: T;
}

/**
 * Replays the changelog oldest first. An item whose last change put it in use
 * must be listed in a uses section, and one whose last change took it out of
 * use must not be.
 */
export const findChangelogConflicts = <T extends ChangelogUpdate>(
  updates: readonly T[],
  listed: ReadonlySet<string>
): ChangelogConflict<T>[] => {
  const latest = new Map<string, { inUse: boolean; update: T }>();

  for (const update of updates.toSorted(
    (a, b) => Date.parse(a.date) - Date.parse(b.date)
  )) {
    for (const change of update.changes) {
      if (change.from !== undefined) {
        latest.set(change.from, { inUse: false, update });
      }

      latest.set(change.item, { inUse: change.type !== "removed", update });
    }
  }

  return [...latest].flatMap(([item, { inUse, update }]) => {
    if (inUse === listed.has(item)) {
      return [];
    }

    const day = update.date.slice(0, 10);

    return [
      {
        message: inUse
          ? `Uses changelog adds "${item}" on ${day}, but no uses section lists it`
          : `Uses changelog drops "${item}" on ${day}, but a uses section still lists it`,
        update,
      },
    ];
  });
};
