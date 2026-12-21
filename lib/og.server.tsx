import { Buffer } from "node:buffer";

import { ImageResponse } from "@cf-wasm/og/workerd";
import { env } from "cloudflare:workers";

import { ogTitle } from "@/lib/og-title";

const CACHE_NAME = "johnie-se-og";

const cachedAsset = <T,>(path: string, decode: (data: ArrayBuffer) => T) => {
  let pending: Promise<T> | undefined;

  const load = async (requestUrl: string) => {
    try {
      const response = await env.ASSETS.fetch(new URL(path, requestUrl));

      if (!response.ok) {
        throw new Error(`Failed to load ${path}: ${response.status}`);
      }

      return decode(await response.arrayBuffer());
    } catch (error) {
      pending = undefined;
      throw error;
    }
  };

  return async (requestUrl: string) => {
    pending ??= load(requestUrl);

    return await pending;
  };
};

const loadFont = cachedAsset("/fonts/Inter-Bold.ttf", (data) => data);

const loadBackground = cachedAsset(
  "/images/og-image.png",
  (data) => `data:image/png;base64,${Buffer.from(data).toString("base64")}`
);

const openCache = async () => {
  try {
    return await caches.open(CACHE_NAME);
  } catch (error) {
    console.error("OG image cache unavailable:", error);

    return null;
  }
};

export const renderOgImage = async (request: Request) => {
  const title = ogTitle(new URL(request.url).searchParams.get("title"));

  // WARNING: Cached images outlive deploys; bump the version when the design changes.
  const cacheKey = new Request(
    `https://cache.johnie.se/og/v1?title=${encodeURIComponent(title)}`
  );

  try {
    const cache = await openCache();
    const hit = await cache?.match(cacheKey);

    if (hit) {
      const withMutableHeaders = new Response(hit.body, hit);

      return withMutableHeaders;
    }

    const [fontData, background] = await Promise.all([
      loadFont(request.url),
      loadBackground(request.url),
    ]);

    const image = await ImageResponse.async(
      <div
        style={{
          alignItems: "flex-start",
          backgroundImage: `url(${background})`,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <div
          style={{
            backgroundClip: "text",
            backgroundImage: "linear-gradient(to right, #fafafa, #d4d4d4)",
            color: "transparent",
            display: "flex",
            fontFamily: "Inter",
            fontSize: 100,
            fontStyle: "normal",
            fontWeight: "bold",
            letterSpacing: "-0.05em",
            lineHeight: "120px",
            marginLeft: 190,
            marginRight: 190,
            textShadow: "0 0 15px rgba(0, 0, 0, 0.25)",
            whiteSpace: "pre-wrap",
          }}
        >
          {title}
        </div>
      </div>,
      {
        fonts: [{ data: fontData, name: "Inter", style: "normal" }],
        headers: {
          "Cache-Control": "public, immutable, no-transform, max-age=31536000",
        },
        height: 1080,
        width: 1920,
      }
    );

    await cache?.put(cacheKey, image.clone());

    return image;
  } catch (error) {
    console.error("Failed to generate OG image:", error);

    return new Response("Failed to generate image", { status: 500 });
  }
};
