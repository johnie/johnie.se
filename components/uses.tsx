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
import type { ReactNode } from "react";

import { usesSections, usesUpdatedAt, usesUpdates } from "@/lib/uses";
import { USES_CHANGELOG_ID } from "@/lib/uses-changelog";
import { cn, formatDate } from "@/lib/utils";

const PREVIEW_COUNT = 3;

const MIN_HIDDEN_COUNT = 2;

const CURRENT_SECTION_VIEWPORT_FRACTION = 0.4;

const belowStickyNavClassName = "scroll-mt-16";

const headingClassName = "mt-10 mb-2 text-lg font-medium text-strong";

const inlineLinkClassName =
  "underline decoration-edge underline-offset-2 transition-colors hover:text-strong hover:decoration-muted-foreground";

interface ExpandableProps<T> {
  hiddenItemName?: (item: T) => string;
  items: readonly T[];
  noun: string;
  render: (items: readonly T[], isRest: boolean) => ReactNode;
}

const Expandable = <T,>({
  hiddenItemName,
  items,
  noun,
  render,
}: ExpandableProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);

  if (items.length - PREVIEW_COUNT < MIN_HIDDEN_COUNT) {
    return <>{render(items, false)}</>;
  }

  const rest = items.slice(PREVIEW_COUNT);

  return (
    <Collapsible.Root onOpenChange={setIsOpen} open={isOpen}>
      {render(items.slice(0, PREVIEW_COUNT), false)}
      <Collapsible.Panel
        className="transition-collapse -mx-4 h-(--collapsible-panel-height) overflow-hidden px-4 duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none [&[hidden]:not([hidden='until-found'])]:hidden"
        hiddenUntilFound
      >
        {render(rest, true)}
      </Collapsible.Panel>
      <Collapsible.Trigger className="group hover:bg-surface hover:text-heading active:bg-muted text-muted-foreground -mx-4 mt-1 flex w-[calc(100%+2rem)] cursor-pointer items-center gap-x-1.5 rounded-xl px-4 py-2 text-sm transition-colors active:duration-0">
        <span className="shrink-0">
          {isOpen ? "Show less" : `Show ${rest.length} ${noun}`}
        </span>
        <CaretDownIcon
          aria-hidden="true"
          className="shrink-0 transition-transform duration-200 group-data-panel-open:rotate-180"
          size={12}
          weight="bold"
        />
        {hiddenItemName && !isOpen ? (
          <span aria-hidden="true" className="min-w-0 truncate">
            · {rest.map(hiddenItemName).join(", ")}
          </span>
        ) : null}
      </Collapsible.Trigger>
    </Collapsible.Root>
  );
};

const UsesItem = ({ item }: { item: UsesSection["items"][number] }) => (
  <div
    className={cn(
      "group target:bg-muted/70 hover:bg-surface has-[a:active]:bg-muted relative -mx-4 flex items-center gap-x-4 rounded-xl px-4 py-3 transition-colors has-[a:active]:duration-0",
      belowStickyNavClassName
    )}
    id={item.id}
  >
    <div className="flex min-w-0 flex-auto flex-col gap-y-0.5">
      <a
        className="text-strong focus-visible:after:ring-faint text-sm font-medium after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset"
        href={item.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {item.name}
        <ArrowUpRightIcon
          aria-hidden="true"
          className="text-muted-foreground ml-1 inline align-[-1px] pointer-fine:hidden"
          size={12}
          weight="bold"
        />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <p className="text-caption text-muted-foreground leading-5 text-pretty">
        {item.description}
      </p>
      {item.post ? (
        <Link
          className="text-caption text-body decoration-edge hover:text-strong hover:decoration-muted-foreground focus-visible:ring-faint relative mt-1 inline-flex items-center gap-x-1 self-start rounded-sm underline underline-offset-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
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
      className="bg-muted text-body hidden size-7 shrink-0 -translate-x-1 items-center justify-center rounded-full opacity-0 transition duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-has-[a:focus-visible]:translate-x-0 group-has-[a:focus-visible]:opacity-100 pointer-fine:flex"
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
    className={belowStickyNavClassName}
    id={section.id}
  >
    <h2 className={headingClassName} id={`${section.id}-heading`}>
      <a className="hover:underline" href={`#${section.id}`}>
        {section.title}
      </a>
    </h2>
    {section.description === undefined ? null : (
      <p className="text-muted-foreground mb-2 text-sm">
        {section.description}
      </p>
    )}
    {section.expanded ? (
      <UsesItemList items={section.items} />
    ) : (
      <Expandable
        hiddenItemName={(item) => item.name}
        items={section.items}
        noun="more"
        render={(items) => <UsesItemList items={items} />}
      />
    )}
  </section>
);

const CategoryNav = () => {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ids = [
      ...usesSections.map((section) => section.id),
      USES_CHANGELOG_ID,
    ];

    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * CURRENT_SECTION_VIEWPORT_FRACTION;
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

    const chip =
      currentId === null
        ? null
        : scroller?.querySelector(`a[href="#${currentId}"]`);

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
      <div
        className="relative flex [scrollbar-width:none] gap-1.5 overflow-x-auto max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] max-sm:pr-8 sm:flex-wrap"
        ref={scrollerRef}
      >
        {usesSections.map((section) => (
          <a
            aria-current={section.id === currentId ? "true" : undefined}
            className="text-muted-foreground hover:bg-surface aria-[current=true]:border-faint aria-[current=true]:text-strong flex shrink-0 items-center gap-x-1.5 rounded-full border px-3 py-1 text-sm transition duration-150 active:scale-[0.96] active:duration-0"
            href={`#${section.id}`}
            key={section.id}
          >
            {section.title}
            <span className="text-muted-foreground text-xs tabular-nums">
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
    className: "text-success",
    Icon: PlusIcon,
  },
  removed: {
    className: "text-muted-foreground",
    Icon: MinusIcon,
  },
  swapped: {
    className: "text-body",
    Icon: ArrowsLeftRightIcon,
  },
} as const;

const CurrentItem = ({ change }: { change: UsesChange }) => {
  const name = <span className="text-strong font-medium">{change.item}</span>;

  if (!change.link) {
    return name;
  }

  return (
    <>
      <a className={inlineLinkClassName} href={`#${change.link.id}`}>
        {name}
      </a>
      <span className="max-sm:text-caption text-muted-foreground max-sm:block">
        <span className="max-sm:hidden"> · </span>
        {change.link.section}
      </span>
    </>
  );
};

const RetiredItem = ({ name }: { name: string }) => (
  <del className="text-muted-foreground decoration-faint">{name}</del>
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
          "bg-background flex size-5 shrink-0 items-center justify-center rounded-full border",
          className
        )}
      >
        <Icon size={10} weight="bold" />
      </span>
      <div className="text-body min-w-0 text-sm leading-5">
        <p>{children}</p>
        {note === undefined ? null : (
          <p className="text-caption text-muted-foreground mt-0.5 leading-5 text-pretty">
            {note}
          </p>
        )}
      </div>
    </li>
  );
};

const UsesUpdateEntry = ({ update }: { update: UsesUpdate }) => {
  const rows: UsesChange[] = [];
  const droppedWithoutNote: string[] = [];

  for (const change of update.changes) {
    if (change.type === "removed" && change.note === undefined) {
      droppedWithoutNote.push(change.item);
    } else {
      rows.push(change);
    }
  }

  return (
    <li>
      <h3 className="text-heading text-sm font-medium">
        <time dateTime={update.date}>{formatDate(update.date)}</time>
      </h3>
      {update.summary === undefined ? null : (
        <p className="text-muted-foreground mt-1 text-sm text-pretty">
          {update.summary}
        </p>
      )}
      <ul className="before:bg-border relative mt-4 flex flex-col gap-y-3 before:absolute before:inset-y-2.5 before:left-2.5 before:w-px before:-translate-x-1/2">
        {rows.map((change) => (
          <ChangeRow
            key={`${change.type}:${change.item}`}
            note={change.note}
            type={change.type}
          >
            <ChangeText change={change} />
          </ChangeRow>
        ))}
        {droppedWithoutNote.length > 0 ? (
          <ChangeRow type="removed">
            Dropped{" "}
            {droppedWithoutNote.map((name, index) => (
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
    className={belowStickyNavClassName}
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
    <p className="text-muted-foreground mb-6 text-sm">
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

export const Uses = () => {
  if (usesSections.length === 0) {
    return null;
  }

  return (
    <div>
      {usesUpdatedAt === undefined ? null : (
        <p className="text-muted-foreground mt-4 text-sm">
          Last updated{" "}
          <time dateTime={usesUpdatedAt}>{formatDate(usesUpdatedAt)}</time>
          <span aria-hidden="true"> · </span>
          <a className={inlineLinkClassName} href={`#${USES_CHANGELOG_ID}`}>
            See what changed
          </a>
        </p>
      )}
      <CategoryNav />
      {usesSections.map((section) => (
        <UsesSectionList key={section.id} section={section} />
      ))}
      {usesUpdates.length > 0 ? <UsesChangelog /> : null}
    </div>
  );
};
