import contentCollections from "@content-collections/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        plugins: [contentCollections()],
        test: { include: ["test/**/*.test.ts"], name: "unit" },
      },
      {
        extends: true,
        test: { include: ["test/seo.test.mjs"], name: "seo" },
      },
    ],
  },
});
