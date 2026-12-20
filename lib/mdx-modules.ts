import type { MDXContent } from "mdx/types";
import { lazy } from "react";
import type { LazyExoticComponent } from "react";

interface MdxModule {
  default: MDXContent;
}

const loaders = new Map(
  Object.entries(
    import.meta.glob<MdxModule>([
      "/content/*.mdx",
      "/content/page/*.mdx",
      "/content/til/*.mdx",
    ])
  )
);

type MdxComponent = MDXContent | LazyExoticComponent<MDXContent>;

const components = new Map<string, MdxComponent>();

const getLoader = (mdxPath: string) => {
  const load = loaders.get(mdxPath);

  if (load === undefined) {
    throw new Error(`Missing MDX module: ${mdxPath}`);
  }

  return load;
};

/** Resolves an MDX module and seeds its component, so navigation never commits the lazy fallback. */
export const preloadMdx = async (mdxPath: string) => {
  const module = await getLoader(mdxPath)();

  components.set(mdxPath, module.default);
};

export const getMdxComponent = (mdxPath: string) => {
  let component = components.get(mdxPath);

  if (component === undefined) {
    component = lazy(getLoader(mdxPath));
    components.set(mdxPath, component);
  }

  return component;
};
