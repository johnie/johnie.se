import { Collapsible } from "@base-ui/react/collapsible";
import {
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  ArrowUpRightIcon,
  CaretDownIcon,
  MinusIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { UsesSection, UsesUpdate } from "content-collections";
import { useEffect, useRef, useState } from "react";
import type { JSX, ReactNode } from "react";

import { usesSections, usesUpdatedAt, usesUpdates } from "@/lib/uses";
import { USES_CHANGELOG_ID } from "@/lib/uses-changelog";
import { cn, formatDate } from "@/lib/utils";

const PREVIEW_COUNT = 3;

/** How far down the viewport a section must reach to count as the one being read. */
const READING_LINE = 0.4;

// Clears the sticky category bar when jumping to a section or item.
const anchorOffsetClassName = "scroll-mt-16";

const headingClassName =
  "mt-10 mb-2 text-lg font-medium text-neutral-800 dark:text-neutral-100";

const mutedClassName = "text-neutral-500 dark:text-neutral-400";

const inlineLinkClassName =
  "underline decoration-neutral-300 underline-offset-2 transition-colors hover:text-neutral-900 hover:decoration-neutral-500 dark:decoration-neutral-700 dark:hover:text-neutral-100 dark:hover:decoration-neutral-400";

interface ExpandableProps<T> {
  /** Names the hidden items in the collapsed toggle, so they stay skimmable. */
  itemName?: (item: T) => string;
  items: readonly T[];
  /** What the hidden items are, as in "Show 4 more". */
  noun: string;
  /** Renders the preview, then the hidden rest (`isRest`) in its own list. */
  render: (items: readonly T[], isRest: boolean) => ReactNode;
}

const Expandable = <T,>({
  itemName,
  items,
  noun,
  render,
}: ExpandableProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);

  // Hiding a single item behind a toggle costs more than it saves.
  if (items.length <= PREVIEW_COUNT + 1) {
    return render(items, false);
  }

  const rest = items.slice(PREVIEW_COUNT);

  return (
    <Collapsible.Root onOpenChange={setIsOpen} open={isOpen}>
      {render(items.slice(0, PREVIEW_COUNT), false)}
      {/* hiddenUntilFound lets find-in-page and #item links reach and open
          collapsed items. -mx-4 px-4 keeps the rows' -mx-4 hover background
          inside overflow-hidden. */}
      <Collapsible.Panel
        className="-mx-4 h-(--collapsible-panel-height) overflow-hidden px-4 transition-[height,opacity] duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none [&[hidden]:not([hidden='until-found'])]:hidden"
        hiddenUntilFound
      >
        {render(rest, true)}
      </Collapsible.Panel>
      <Collapsible.Trigger
        className={cn(
          "group -mx-4 mt-1 flex w-[calc(100%+2rem)] cursor-pointer items-center gap-x-1.5 rounded-xl px-4 py-2 text-sm transition-colors hover:bg-neutral-50 hover:text-neutral-700 active:bg-neutral-100 active:duration-0 dark:hover:bg-neutral-900 dark:hover:text-neutral-200 dark:active:bg-neutral-800",
          mutedClassName
        )}
      >
        <span className="shrink-0">
          {isOpen ? "Show less" : `Show ${rest.length} ${noun}`}
        </span>
        <CaretDownIcon
          aria-hidden="true"
          className="shrink-0 transition-transform duration-200 group-data-panel-open:rotate-180"
          size={12}
          weight="bold"
        />
        {/* The names repeat the hidden rows, so screen readers skip them. */}
        {itemName && !isOpen ? (
          <span aria-hidden="true" className="min-w-0 truncate">
            · {rest.map(itemName).join(", ")}
          </span>
        ) : null}
      </Collapsible.Trigger>
    </Collapsible.Root>
  );
};

// The row is a div whose name link stretches over it (after:inset-0), so a
// post link can sit inside the row without nesting one link in another.
const UsesItem = ({ item }: { item: UsesSection["items"][number] }) => (
  <div
    className={cn(
      "group relative -mx-4 flex items-center gap-x-4 rounded-xl px-4 py-3 transition-colors target:bg-neutral-100 hover:bg-neutral-50 has-[a:active]:bg-neutral-100 has-[a:active]:duration-0 dark:target:bg-neutral-800/70 dark:hover:bg-neutral-900 dark:has-[a:active]:bg-neutral-800",
      anchorOffsetClassName
    )}
    id={item.id}
  >
    <div className="flex min-w-0 flex-auto flex-col gap-y-0.5">
      <a
        className="text-sm font-medium text-neutral-900 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-neutral-500 focus-visible:after:ring-inset dark:text-neutral-100"
        href={item.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {item.name}
        {/* Touch screens get no hover arrow, so mark the link inline. */}
        <ArrowUpRightIcon
          aria-hidden="true"
          className={cn(
            "ml-1 inline align-[-1px] pointer-fine:hidden",
            mutedClassName
          )}
          size={12}
          weight="bold"
        />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <p className={cn("text-[13px] leading-5 text-pretty", mutedClassName)}>
        {item.description}
      </p>
      {item.post ? (
        <Link
          className="relative mt-1 inline-flex items-center gap-x-1 self-start rounded-sm text-[13px] text-neutral-600 underline decoration-neutral-300 underline-offset-2 transition-colors hover:text-neutral-900 hover:decoration-neutral-500 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none dark:text-neutral-300 dark:decoration-neutral-700 dark:hover:text-neutral-100 dark:hover:decoration-neutral-400"
          params={{ slug: item.post.slug }}
          to="/writing/$slug"
        >
          Read: {item.post.title}
          <ArrowRightIcon aria-hidden="true" size={12} weight="bold" />
        </Link>
      ) : null}
    </div>
    <span
      aria-hidden="true"
      className="hidden size-7 shrink-0 -translate-x-1 items-center justify-center rounded-full bg-neutral-200/60 text-neutral-600 opacity-0 transition-[opacity,translate] duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-has-[a:focus-visible]:translate-x-0 group-has-[a:focus-visible]:opacity-100 dark:bg-neutral-800 dark:text-neutral-300 pointer-fine:flex"
    >
      <ArrowUpRightIcon size={14} weight="bold" />
    </span>
  </div>
);

const UsesItemList = ({
  items,
}: {
  items: readonly UsesSection["items"][number][];
}) => (
  <ul>
    {items.map((item) => (
      <li key={item.name}>
        <UsesItem item={item} />
      </li>
    ))}
  </ul>
);

const UsesSectionList = ({ section }: { section: UsesSection }) => (
  <section
    aria-labelledby={`${section.id}-heading`}
    className={anchorOffsetClassName}
    id={section.id}
  >
    <h2 className={headingClassName} id={`${section.id}-heading`}>
      <a className="hover:underline" href={`#${section.id}`}>
        {section.title}
      </a>
    </h2>
    {section.description ? (
      <p className={cn("mb-2 text-sm", mutedClassName)}>
        {section.description}
      </p>
    ) : null}
    {section.expanded ? (
      <UsesItemList items={section.items} />
    ) : (
      <Expandable
        itemName={(item) => item.name}
        items={section.items}
        noun="more"
        render={(items) => <UsesItemList items={items} />}
      />
    )}
  </section>
);

/**
 * Section chips that stay on screen while scrolling. The chip of the section
 * crossing the reading line is marked current and kept scrolled into view.
 */
const CategoryNav = () => {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The changelog ends the last section, so reaching it clears the chips.
    const ids = [
      ...usesSections.map((section) => section.id),
      USES_CHANGELOG_ID,
    ];

    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      let reached: string | null = null;

      for (const id of ids) {
        const top = document
          .querySelector(`#${id}`)
          ?.getBoundingClientRect().top;

        if (top !== undefined && top <= line) {
          reached = id;
        }
      }

      setCurrentId(reached === USES_CHANGELOG_ID ? null : reached);
    };

    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;

    const chip = currentId
      ? scroller?.querySelector(`a[href="#${currentId}"]`)
      : null;

    if (!(scroller && chip instanceof HTMLElement)) {
      return;
    }

    const isHidden =
      chip.offsetLeft < scroller.scrollLeft ||
      chip.offsetLeft + chip.offsetWidth >
        scroller.scrollLeft + scroller.clientWidth;

    if (isHidden) {
      scroller.scrollTo({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        left: chip.offsetLeft - scroller.clientWidth / 3,
      });
    }
  }, [currentId]);

  return (
    <nav
      aria-label="Categories"
      className="bg-background/85 reduced-transparency:bg-background reduced-transparency:backdrop-blur-none sticky top-0 z-10 -mx-4 mt-6 px-4 py-3 backdrop-blur-sm"
    >
      {/* Narrow screens scroll the chips sideways, with a fade hinting at
          more; wider ones wrap rather than hide a chip. */}
      <div
        className="relative flex [scrollbar-width:none] gap-1.5 overflow-x-auto max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] max-sm:pr-8 sm:flex-wrap"
        ref={scrollerRef}
      >
        {usesSections.map((section) => (
          <a
            aria-current={section.id === currentId ? "true" : undefined}
            className="flex shrink-0 items-center gap-x-1.5 rounded-full border border-neutral-200 px-3 py-1 text-sm text-neutral-600 transition-[background-color,border-color,color,scale] duration-150 hover:bg-neutral-50 active:scale-[0.96] active:duration-0 aria-[current=true]:border-neutral-400 aria-[current=true]:text-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:aria-[current=true]:border-neutral-500 dark:aria-[current=true]:text-neutral-100"
            href={`#${section.id}`}
            key={section.id}
          >
            {section.title}
            <span className={cn("text-xs tabular-nums", mutedClassName)}>
              {section.items.length}
            </span>
          </a>
        ))}
      </div>
    </nav>
  );
};

type UsesChange = UsesUpdate["changes"][number];

const CHANGE_ICONS = {
  added: {
    className: "text-emerald-600 dark:text-emerald-400",
    Icon: PlusIcon,
  },
  removed: {
    className: mutedClassName,
    Icon: MinusIcon,
  },
  swapped: {
    className: "text-neutral-600 dark:text-neutral-300",
    Icon: ArrowsLeftRightIcon,
  },
} as const;

/** An item now in use, linked to its row when the page still lists it. */
const CurrentItem = ({ change }: { change: UsesChange }) => {
  const name = (
    <span className="font-medium text-neutral-900 dark:text-neutral-100">
      {change.item}
    </span>
  );

  if (!change.link) {
    return name;
  }

  return (
    <>
      <a className={inlineLinkClassName} href={`#${change.link.id}`}>
        {name}
      </a>
      {/* Inline after the name on wide screens, its own line on narrow ones. */}
      <span className={cn("max-sm:block max-sm:text-[13px]", mutedClassName)}>
        <span className="max-sm:hidden"> · </span>
        {change.link.section}
      </span>
    </>
  );
};

const RetiredItem = ({ name }: { name: string }) => (
  <del className="text-neutral-500 decoration-neutral-400 dark:text-neutral-400 dark:decoration-neutral-500">
    {name}
  </del>
);

const ChangeText = ({ change }: { change: UsesChange }) => {
  switch (change.type) {
    case "added": {
      return (
        <>
          Added <CurrentItem change={change} />
        </>
      );
    }

    case "removed": {
      return (
        <>
          Dropped <RetiredItem name={change.item} />
        </>
      );
    }

    case "swapped": {
      return (
        <>
          Replaced <RetiredItem name={change.from} /> with{" "}
          <CurrentItem change={change} />
        </>
      );
    }

    default: {
      return change satisfies never;
    }
  }
};

const ChangeRow = ({
  children,
  note,
  type,
}: {
  children: ReactNode;
  note?: string;
  type: UsesChange["type"];
}) => {
  const { className, Icon } = CHANGE_ICONS[type];

  return (
    <li className="relative flex gap-x-3">
      <span
        aria-hidden="true"
        className={cn(
          "bg-background flex size-5 shrink-0 items-center justify-center rounded-full border border-neutral-200 dark:border-neutral-800",
          className
        )}
      >
        <Icon size={10} weight="bold" />
      </span>
      <div className="min-w-0 text-sm leading-5 text-neutral-600 dark:text-neutral-300">
        <p>{children}</p>
        {note ? (
          <p
            className={cn(
              "mt-0.5 text-[13px] leading-5 text-pretty",
              mutedClassName
            )}
          >
            {note}
          </p>
        ) : null}
      </div>
    </li>
  );
};

const UsesUpdateEntry = ({ update }: { update: UsesUpdate }) => {
  // Drops without a note share one row instead of one row each.
  const rows: UsesChange[] = [];
  const dropped: string[] = [];

  for (const change of update.changes) {
    if (change.type === "removed" && !change.note) {
      dropped.push(change.item);
    } else {
      rows.push(change);
    }
  }

  return (
    <li>
      <h3 className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
        <time dateTime={update.date}>{formatDate(update.date)}</time>
      </h3>
      {update.summary ? (
        <p className={cn("mt-1 text-sm text-pretty", mutedClassName)}>
          {update.summary}
        </p>
      ) : null}
      {/* The rail runs behind the icons; their page-colored fill hides it. */}
      <ul className="relative mt-4 flex flex-col gap-y-3 before:absolute before:inset-y-2.5 before:left-2.5 before:w-px before:-translate-x-1/2 before:bg-neutral-200 dark:before:bg-neutral-800">
        {rows.map((change) => (
          <ChangeRow
            key={`${change.type}:${change.item}`}
            note={change.note}
            type={change.type}
          >
            <ChangeText change={change} />
          </ChangeRow>
        ))}
        {dropped.length > 0 ? (
          <ChangeRow type="removed">
            Dropped{" "}
            {dropped.map((name, index) => (
              <span key={name}>
                {index > 0 ? ", " : null}
                <RetiredItem name={name} />
              </span>
            ))}
          </ChangeRow>
        ) : null}
      </ul>
    </li>
  );
};

const UsesChangelog = () => (
  <section
    aria-labelledby={`${USES_CHANGELOG_ID}-heading`}
    className={anchorOffsetClassName}
    id={USES_CHANGELOG_ID}
  >
    <h2
      className={cn(headingClassName, "mt-14")}
      id={`${USES_CHANGELOG_ID}-heading`}
    >
      <a className="hover:underline" href={`#${USES_CHANGELOG_ID}`}>
        Changelog
      </a>
    </h2>
    <p className={cn("mb-6 text-sm", mutedClassName)}>
      What came and went, newest first.
    </p>
    <Expandable
      items={usesUpdates}
      noun="older"
      render={(updates, isRest) => (
        <ol className={cn("flex flex-col gap-y-8", isRest && "pt-8")}>
          {updates.map((update) => (
            <UsesUpdateEntry key={update.id} update={update} />
          ))}
        </ol>
      )}
    />
  </section>
);

export const Uses = (): JSX.Element | null => {
  if (usesSections.length === 0) {
    return null;
  }

  return (
    <div>
      {usesUpdatedAt ? (
        <p className={cn("mt-4 text-sm", mutedClassName)}>
          Last updated{" "}
          <time dateTime={usesUpdatedAt}>{formatDate(usesUpdatedAt)}</time>
          <span aria-hidden="true"> · </span>
          <a className={inlineLinkClassName} href={`#${USES_CHANGELOG_ID}`}>
            See what changed
          </a>
        </p>
      ) : null}
      <CategoryNav />
      {usesSections.map((section) => (
        <UsesSectionList key={section.id} section={section} />
      ))}
      {usesUpdates.length > 0 ? <UsesChangelog /> : null}
    </div>
  );
};
