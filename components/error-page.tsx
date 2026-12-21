/** A full reload also recovers tabs whose code chunks a newer deploy removed. */
export const ErrorPage = () => (
  <div className="flex flex-col items-center justify-center" role="alert">
    <span className="text-muted-foreground text-lg font-medium">
      Something went wrong
    </span>
    <p className="text-muted-foreground mt-2 text-sm">
      This page couldn&apos;t load. Reloading usually fixes it.
    </p>
    <button
      className="ring-offset-background focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 mt-6 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
      onClick={() => {
        window.location.reload();
      }}
      type="button"
    >
      Reload page
    </button>
  </div>
);
