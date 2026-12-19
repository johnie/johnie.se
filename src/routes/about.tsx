import { createFileRoute } from "@tanstack/react-router";

import { Mdx } from "@/components/mdx";
import {
  HEADSHOT_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/constants";
import { createPageHead, serializeJsonLd } from "@/lib/metadata";
import { loadPage } from "@/lib/pages";

const About = () => {
  const { page } = Route.useLoaderData();

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    description: SITE_DESCRIPTION,
    jobTitle: "Head of Engineering",
    worksFor: {
      "@type": "Organization",
      name: "Omni",
      url: "https://omni.se",
    },
    name: SITE_NAME,
    sameAs: [
      "https://github.com/johnie",
      "https://www.linkedin.com/in/johniehjelm",
    ],
    url: SITE_URL,
  };

  const personSchemaJson = serializeJsonLd(personSchema);

  return (
    <div>
      <script type="application/ld+json">{personSchemaJson}</script>
      <article>
        <header className="mb-10 grid gap-6 md:-mr-8 md:mb-12 md:grid-cols-[1fr_auto] md:items-center md:gap-10 lg:-mr-12">
          <img
            alt={SITE_NAME}
            className="h-auto w-full rounded-lg md:order-last md:w-64"
            decoding="async"
            fetchPriority="high"
            height={848}
            loading="eager"
            sizes="(min-width: 48rem) 16rem, calc(100vw - 2rem)"
            src={HEADSHOT_URL}
            srcSet={`/images/johnie-hjelm-headshot-512.webp 512w, /images/johnie-hjelm-headshot-680.webp 680w, ${HEADSHOT_URL} 848w`}
            width={848}
          />
          <div>
            <h1 className="max-w-[10em] bg-linear-to-r from-neutral-800 to-neutral-500 bg-clip-text text-3xl font-semibold tracking-tight text-balance text-transparent md:text-4xl dark:from-neutral-100 dark:to-neutral-300">
              {page.title}
            </h1>
            <p className="mt-5 leading-7 text-pretty">{page.intro}</p>
          </div>
        </header>
        <div className="prose prose-quoteless prose-neutral dark:prose-invert">
          <Mdx path={page.mdxPath} />
        </div>
      </article>
    </div>
  );
};

export const Route = createFileRoute("/about")({
  loader: async () => ({ page: await loadPage("about") }),
  head: () =>
    createPageHead({
      description:
        "How Johnie Hjelm went from self-taught developer to Head of Engineering at Omni, living with spinal muscular atrophy and using AI as assistive technology long before it was a trend.",
      path: "/about",
      title: "About",
    }),
  component: About,
});
