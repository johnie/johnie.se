import { Link } from "@tanstack/react-router";
import type { MDXComponents } from "mdx/types";
import { Suspense } from "react";
import type * as React from "react";

import { Bio } from "@/components/bio";
import { PageTitle } from "@/components/page-title";
import { CONTENT_IMAGE_SIZES } from "@/lib/constants";
import { getMdxComponent } from "@/lib/mdx-modules";

type CustomLinkProps = React.ComponentProps<"a">;

const CustomLink = ({ children, href, ...props }: CustomLinkProps) => {
  if (href?.startsWith("/") === true) {
    return (
      <Link href={href} to="." {...props}>
        {children}
      </Link>
    );
  }

  if (href?.startsWith("http") === true) {
    return (
      <a href={href} rel="noopener noreferrer" target="_blank" {...props}>
        {children}
      </a>
    );
  }

  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
};

type RoundedImageProps = Omit<React.ComponentProps<"img">, "alt"> & {
  alt: string;
  priority?: boolean;
};

const RoundedImage = ({
  alt,
  priority = false,
  ...props
}: RoundedImageProps) => (
  <img
    alt={alt}
    className="rounded-lg"
    decoding="async"
    fetchPriority={priority ? "high" : undefined}
    loading={priority ? "eager" : "lazy"}
    sizes={CONTENT_IMAGE_SIZES}
    {...props}
  />
);

interface CalloutProps {
  children: React.ReactNode;
  emoji: string;
}

const Callout: React.FC<CalloutProps> = ({ emoji, children }) => (
  <div className="border-edge bg-muted text-strong mb-8 flex items-center rounded border p-1 px-4 py-3 text-sm">
    <div className="mr-4 flex w-4 items-center">{emoji}</div>
    <div className="callout w-full">{children}</div>
  </div>
);

const H2 = ({ children, ...props }: React.ComponentProps<"h2">) => (
  <h2 className="text-heading mb-6 text-xl font-semibold" {...props}>
    {children}
  </h2>
);

const H3 = ({ children, ...props }: React.ComponentProps<"h3">) => (
  <h3
    className="text-heading scroll-m-20 text-lg font-semibold tracking-tight"
    {...props}
  >
    {children}
  </h3>
);

const UL = (props: React.ComponentProps<"ul">) => (
  <ul className="my-6 list-disc [&>li]:mt-2" {...props} />
);

const components: MDXComponents = {
  Bio,
  Callout,
  Image: RoundedImage,
  a: CustomLink,
  h1: PageTitle,
  h2: H2,
  h3: H3,
  ul: UL,
};

export const Mdx = ({ path }: { path: string }) => {
  const Content = getMdxComponent(path);

  return (
    <Suspense fallback={null}>
      {/* oxlint-disable-next-line react/static-components -- The module registry memoizes lazy component identity by path. */}
      <Content components={components} />
    </Suspense>
  );
};
