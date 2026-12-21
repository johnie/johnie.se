import { Link, createFileRoute } from "@tanstack/react-router";

import { OmniLogo } from "@/components/omni-logo";
import { PostList } from "@/components/post-list";
import { Projects } from "@/components/projects";
import { SocialLinks } from "@/components/social-links";
import { WorkExperience } from "@/components/work";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";
import { createPageHead, serializeJsonLd } from "@/lib/metadata";
import { loadViewCounts } from "@/lib/views.functions";
import { writing } from "@/lib/writing";

const featuredPosts = writing.posts.filter((post) => post.featured);

const WEBSITE_JSON_LD = serializeJsonLd({
  "@context": "https://schema.org",
  "@type": "WebSite",
  author: { "@type": "Person", name: SITE_NAME, url: SITE_URL },
  description: SITE_DESCRIPTION,
  name: SITE_NAME,
  url: SITE_URL,
});

const Home = () => {
  const { viewCounts } = Route.useLoaderData();

  return (
    <div>
      <script type="application/ld+json">{WEBSITE_JSON_LD}</script>
      <h1 className="tracking-heading text-heading mt-1.5 text-xl leading-snug">
        I&rsquo;m <span className="font-semibold">Johnie Hjelm</span>, Head of
        Engineering at{" "}
        <a
          className="inline-block transition-opacity hover:opacity-70"
          href="https://omni.se"
          rel="noopener noreferrer"
          target="_blank"
        >
          <OmniLogo className="inline-block h-[0.8em] w-auto align-baseline" />
          <span className="sr-only">Omni</span>
        </a>
        . I build teams, still write code, and think a lot about where the craft
        goes when typing stops being the bottleneck.
      </h1>
      <p className="text-muted-foreground mt-8 leading-6.25">
        I started as a high school intern at a Stockholm web agency in 2009,
        doing design and code because I couldn&rsquo;t pick one. I&rsquo;ve
        always hunted for shortcuts: remapped keys, snippets, tools, little
        scripts, anything to keep up with my own brain. I have spinal muscular
        atrophy, and around twenty-five my hands started falling behind, so the
        hunt got serious. Nothing ever fully closed the gap. AI is the first
        tool that finally keeps up with what I want to build.
      </p>
      <p className="text-muted-foreground mt-8 leading-6.25">
        I write about leadership, AI, and building when your body changes the
        rules. The{" "}
        <Link
          className="text-body decoration-edge underline underline-offset-2"
          to="/about"
        >
          longer version
        </Link>{" "}
        is on the about page.
      </p>
      <SocialLinks />
      {featuredPosts.length > 0 ? (
        <>
          <h2 className="text-heading mt-10 mb-2 font-medium">Start Here</h2>
          <PostList posts={featuredPosts} viewCounts={viewCounts} />
        </>
      ) : null}
      <h2 className="text-heading mt-10 mb-2 font-medium">Work</h2>
      <WorkExperience />
      <h2 className="text-heading mt-10 mb-2 font-medium">Projects</h2>
      <Projects />
    </div>
  );
};

export const Route = createFileRoute("/")({
  loader: () => ({ viewCounts: loadViewCounts() }),
  head: () =>
    createPageHead({
      description:
        "Johnie Hjelm is Head of Engineering at Omni. Writing on engineering leadership, inclusive teams, and AI as assistive technology.",
      path: "/",
      title: "Developer & Engineering Leader",
    }),
  component: Home,
});
