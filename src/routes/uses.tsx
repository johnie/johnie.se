import { createFileRoute } from "@tanstack/react-router";

import { Mdx } from "@/components/mdx";
import { PageTitle } from "@/components/page-title";
import { Uses } from "@/components/uses";
import { createPageHead } from "@/lib/metadata";
import { loadPage } from "@/lib/pages";

const UsesPage = () => {
  const { page } = Route.useLoaderData();

  return (
    <div>
      <PageTitle>{page.title}</PageTitle>
      <div className="prose prose-neutral dark:prose-invert">
        <Mdx path={page.mdxPath} />
      </div>
      <Uses />
    </div>
  );
};

export const Route = createFileRoute("/uses")({
  loader: async () => ({ page: await loadPage("uses") }),
  head: ({ loaderData }) =>
    loaderData
      ? createPageHead({
          description: loaderData.page.summary,
          path: "/uses",
          title: loaderData.page.title,
        })
      : {},
  component: UsesPage,
});
