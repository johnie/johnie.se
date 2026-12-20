import { Buffer } from "node:buffer";

import { ImageResponse } from "@cf-wasm/og/workerd";
import { env } from "cloudflare:workers";

import { SITE_NAME } from "@/lib/constants";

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

export const renderOgImage = async (request: Request) => {
  try {
    const [fontData, background] = await Promise.all([
      loadFont(request.url),
      loadBackground(request.url),
    ]);

    const { searchParams } = new URL(request.url);
    const requestedTitle = searchParams.get("title");

    const postTitle =
      requestedTitle === null || requestedTitle === ""
        ? SITE_NAME
        : requestedTitle;

    return await ImageResponse.async(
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
          {postTitle}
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
  } catch (error) {
    console.error("Failed to generate OG image:", error);

    return new Response("Failed to generate image", { status: 500 });
  }
};
