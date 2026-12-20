import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/og")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { renderOgImage } = await import("@/lib/og.server");

        return await renderOgImage(request);
      },
    },
  },
});
