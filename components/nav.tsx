import { Link } from "@tanstack/react-router";
import { LayoutGroup, m } from "framer-motion";
import type { MouseEvent } from "react";

import {
  preloadCommandPalette,
  useOpenCommandPalette,
} from "@/components/command-palette/provider";
import { NAV_LINKS } from "@/lib/site-links";

export const Navigation = () => {
  const openFrom = useOpenCommandPalette();

  const openCommandPalette = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    openFrom({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <LayoutGroup>
      <nav className="relative flex flex-row items-center justify-end">
        <div className="flex flex-row space-x-2 rounded-lg bg-black p-1 text-sm">
          {NAV_LINKS.map(({ slug, name }) => (
            <Link
              activeOptions={{ exact: slug === "/" }}
              className="relative flex align-middle transition duration-150 before:absolute before:inset-x-0 before:-inset-y-2 active:scale-[0.96] active:duration-0"
              inactiveProps={{
                className: "text-muted-foreground active:text-heading",
              }}
              key={slug}
              to={slug}
            >
              {({ isActive }) => (
                <span className="relative px-3 py-1">
                  {isActive ? (
                    <m.div
                      initial={false}
                      className="bg-muted absolute inset-0 h-full rounded-md"
                      layoutId="sidebar"
                      transition={{ bounce: 0, duration: 0.35, type: "spring" }}
                    />
                  ) : null}
                  <span className="relative z-1">{name}</span>
                </span>
              )}
            </Link>
          ))}
        </div>
        <button
          aria-label="Open command palette (⌘K)"
          className="group text-muted-foreground ml-2 hidden cursor-pointer text-sm transition-transform duration-150 active:scale-[0.94] active:duration-0 md:block"
          onClick={openCommandPalette}
          onFocus={preloadCommandPalette}
          onPointerEnter={preloadCommandPalette}
          type="button"
        >
          <kbd className="bg-muted text-muted-foreground group-hover:bg-edge text-2xs pointer-events-none inline-flex h-5 items-center gap-1 rounded border px-1.5 font-mono font-medium opacity-100 transition-colors select-none">
            <span className="text-xs">⌘</span>K
          </kbd>
        </button>
      </nav>
    </LayoutGroup>
  );
};
