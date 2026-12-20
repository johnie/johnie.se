import { notFound } from "@tanstack/react-router";

/**
 * Narrows `value` to a found entry, or throws TanStack Router's not-found
 * signal so the nearest `notFoundComponent` renders.
 */
export const assertFound: <T>(value: T | undefined) => asserts value is T = (
  value
) => {
  if (value === undefined) {
    notFound({ throw: true });
  }
};
