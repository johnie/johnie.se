import { SITE_NAME } from "@/lib/constants";

const MAX_TITLE_LENGTH = 120;

/** The title to draw on a share image; `requested` comes straight from the query string. */
export const ogTitle = (requested: string | null) => {
  const title = requested?.trim() ?? "";

  if (title === "") {
    return SITE_NAME;
  }

  return title.length > MAX_TITLE_LENGTH
    ? `${title.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`
    : title;
};
