import { createFileRoute, Link } from "@tanstack/react-router";

const WpAdminPage = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
    <div className="max-w-2xl space-y-8">
      <div className="text-muted-foreground space-y-4 text-lg">
        <img
          alt="GIF of a person looking surprised"
          className="mx-auto rounded-lg"
          height={270}
          loading="lazy"
          src="https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExNTAxdXM0c2d0c2hseWZ5b3RhMzMya3lvZTZvdXA3cXFobHo1NGsxdSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/BcMJvmwkmbyWpKkBj3/giphy.gif"
          width={480}
        />
      </div>

      <div className="pt-8">
        <Link
          className="bg-strong text-primary-foreground hover:bg-body inline-block rounded-lg px-6 py-3 text-sm font-medium transition-colors"
          to="/"
        >
          Go back
        </Link>
      </div>
    </div>
  </div>
);

export const Route = createFileRoute("/wp-admin")({
  head: () => ({
    meta: [
      { title: "Login ‹ Johnie|Johnie Hjelm" },
      {
        name: "description",
        content: "Bold of you to assume this is WordPress",
      },
      { name: "robots", content: "noindex, nofollow" },
      { name: "googlebot", content: "noindex, nofollow" },
    ],
  }),
  component: WpAdminPage,
});
