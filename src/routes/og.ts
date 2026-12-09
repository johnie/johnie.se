import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/og")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Satori, opentype.js and resvg only load when an OG image is requested.
        const { renderOgImage } = await import("@/lib/og.server");

        return renderOgImage(request);
      },
    },
  },
});
