import { allPages } from "content-collections";

import { assertFound } from "@/lib/found";
import { preloadMdx } from "@/lib/mdx-modules";

export const loadPage = async (slug: string) => {
  const page = allPages.find((entry) => entry.slug === slug);

  assertFound(page);

  await preloadMdx(page.mdxPath);

  return page;
};
