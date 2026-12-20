import type { ComponentProps } from "react";

/** The gradient heading that opens a page; MDX renders `# heading` with it too. */
export const PageTitle = ({ children, ...props }: ComponentProps<"h1">) => (
  <h1
    className="from-strong to-body mb-8 bg-linear-to-r bg-clip-text text-3xl font-semibold text-transparent"
    {...props}
  >
    {children}
  </h1>
);
