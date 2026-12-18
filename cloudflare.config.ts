import { bindings, defineConfig } from "cf/config";

import { d1DatabaseId } from "./lib/db/cloudflare.ts";

export default defineConfig((ctx) => ({
  worker: {
    compatibilityDate: "2026-10-01",
    compatibilityFlags: ["nodejs_compat"],
    domains: ctx.isPreview ? [] : ["johnie.se"],
    entrypoint: "@tanstack/react-start/server-entry",
    env: {
      ASSETS: bindings.assets(),
      DB: ctx.isPreview
        ? undefined
        : bindings.d1({ id: d1DatabaseId, name: "johnie" }),
      SPOTIFY_API_CLIENT_ID: bindings.secret(),
      SPOTIFY_API_CLIENT_SECRET: bindings.secret(),
      SPOTIFY_API_REFRESH_TOKEN: bindings.secret(),
    },
    name: "johnie",
    observability: { enabled: true },
    previewUrls: true,
    workersDev: false,
  },
}));
