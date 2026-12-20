import { createFileRoute } from "@tanstack/react-router";

import { Mdx } from "@/components/mdx";
import { PageTitle } from "@/components/page-title";
import { createPageHead } from "@/lib/metadata";
import { loadPage } from "@/lib/pages";

const Page = () => {
  const { page } = Route.useLoaderData();

  return (
    <article>
      <PageTitle>{page.title}</PageTitle>
      <div className="prose prose-neutral dark:prose-invert prose-h3:mt-4">
        <Mdx path={page.mdxPath} />
      </div>
    </article>
  );
};

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => ({ page: await loadPage(params.slug) }),
  head: ({ loaderData }) =>
    loaderData
      ? createPageHead({
          description: loaderData.page.summary,
          path: `/${loaderData.page.slug}`,
          title: loaderData.page.title,
        })
      : {},
  component: Page,
});
