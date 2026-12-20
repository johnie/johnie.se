import { SITE_NAME, SITE_URL } from "@/lib/constants";

export const ogImageUrl = (title: string) =>
  `${SITE_URL}/og?title=${encodeURIComponent(title)}`;

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface JsonLd {
  "@context": string;
  "@type": string;
  [property: string]: JsonValue;
}

/** JSON for an `application/ld+json` script; `<` is escaped so it cannot close the tag. */
export const serializeJsonLd = (document: JsonLd) =>
  JSON.stringify(document).replaceAll("<", "\\u003c");

export const createPageHead = ({
  description,
  image,
  openGraph = [],
  path,
  socialTitle,
  title,
  type = "website",
}: {
  description: string;
  /** Absolute share image URL; defaults to the generated image for `title`. */
  image?: string;
  /** Type-specific Open Graph tags, e.g. `article:published_time`. */
  openGraph?: readonly { content: string; property: string }[];
  path: string;
  /** Title for shares; defaults to the document title. */
  socialTitle?: string;
  title: string;
  type?: "article" | "website";
}) => {
  const url = new URL(path, SITE_URL).toString();
  const documentTitle = `${title} | ${SITE_NAME}`;
  const shareTitle = socialTitle ?? documentTitle;
  const imageUrl = image ?? ogImageUrl(title);

  return {
    links: [{ rel: "canonical", href: url }],
    meta: [
      { title: documentTitle },
      { name: "description", content: description },
      { property: "og:title", content: shareTitle },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: imageUrl },
      { property: "og:type", content: type },
      ...openGraph,
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: shareTitle },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: imageUrl },
    ],
  };
};
