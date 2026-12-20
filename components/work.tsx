import { allWorks } from "content-collections";

import { cn } from "@/lib/utils";

const worksNewestFirst = allWorks.toSorted((a, b) => b.startYear - a.startYear);

export const WorkExperience = () => (
  <div>
    {worksNewestFirst.map((work, index, { length }) => {
      const content = (
        <>
          <div className="bg-muted mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-full">
            <div className="text-muted-foreground flex h-full items-center justify-center text-sm font-semibold">
              <img
                alt={`${work.company} logo`}
                className="h-9 w-9"
                decoding="async"
                height="36"
                loading="lazy"
                src={work.image}
                width="36"
              />
            </div>
          </div>
          <div
            className={cn(
              "text-body flex flex-auto flex-col pb-4 text-sm group-hover:border-transparent",
              {
                "border-divider border-b": index + 1 !== length,
              }
            )}
          >
            <div>{work.company}</div>
            <div className="text-muted-foreground flex items-center justify-between gap-x-2">
              <div>{work.role}</div>
              <div className="text-muted-foreground tabular-nums">
                {work.startYear} –{" "}
                {work.present === true ? "Now" : work.endYear}
              </div>
            </div>
          </div>
        </>
      );

      const className = cn(
        "group hover:bg-surface active:bg-muted -mx-4 flex gap-x-4 rounded-xl border-none px-4 pt-4 transition-colors active:duration-0",
        {
          "cursor-default": work.url === undefined,
        }
      );

      if (work.url === undefined) {
        return (
          <div aria-disabled="true" className={className} key={work._meta.path}>
            {content}
          </div>
        );
      }

      return (
        <a
          aria-label={`${work.company}: ${work.role}`}
          className={className}
          href={work.url}
          key={work._meta.path}
          rel="noopener noreferrer"
          target="_blank"
        >
          {content}
        </a>
      );
    })}
  </div>
);
