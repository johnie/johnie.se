import { allProjects } from "content-collections";

import { cn } from "@/lib/utils";

const activeProjects = allProjects
  .filter((project) => project.active === true)
  .toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0));

export const Projects = () => (
  <div>
    {activeProjects.map((project, index, { length }) => {
      const content = (
        <>
          <div className="rounded-logo bg-muted mt-0.5 h-9 w-9 shrink-0 overflow-hidden border">
            <div className="text-muted-foreground flex h-full items-center justify-center text-sm font-semibold">
              <img
                alt=""
                className="h-auto w-auto"
                decoding="async"
                height={36}
                loading="lazy"
                src={project.image}
                width={36}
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
            <div>{project.name}</div>
            <div className="text-muted-foreground flex items-center justify-between gap-x-2">
              <div>{project.description}</div>
              <div className="bg-muted text-body rounded-full border border-black px-2 text-xs">
                {project.projectType}
              </div>
            </div>
          </div>
        </>
      );

      return (
        <a
          className="group hover:bg-surface active:bg-muted -mx-4 flex gap-x-4 rounded-xl border-none px-4 pt-4 transition-colors active:duration-0"
          href={project.url}
          key={project._meta.path}
          rel="noopener noreferrer"
          target="_blank"
        >
          {content}
        </a>
      );
    })}
  </div>
);
