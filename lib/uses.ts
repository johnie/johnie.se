import { allUsesSections, allUsesUpdates } from "content-collections";

export const usesSections = allUsesSections.toSorted(
  (a, b) => a.order - b.order
);

/** Newest first. */
export const usesUpdates = allUsesUpdates.toSorted(
  (a, b) => Date.parse(b.date) - Date.parse(a.date)
);

/** When the lineup last changed. Description edits don't count. */
export const usesUpdatedAt: string | undefined = usesUpdates.at(0)?.date;
