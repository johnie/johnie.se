import { redirect } from "@tanstack/react-router";
import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from "@tanstack/react-start";

import { REDIRECTS } from "@/lib/redirects";

// WARNING: Static assets skip the Worker; public/_headers repeats these headers except the CSP, so change both.
const SECURITY_HEADERS = [
  [
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' pulse.hjelm.cloud; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://i.scdn.co https://media0.giphy.com https://johnie.se; media-src 'none'; connect-src 'self' https://pulse.hjelm.cloud https://api.spotify.com https://accounts.spotify.com; font-src 'self' data:;",
  ],
  ["Referrer-Policy", "origin-when-cross-origin"],
  ["X-Frame-Options", "DENY"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-DNS-Prefetch-Control", "on"],
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
] as const;

const redirectMiddleware = createMiddleware().server(
  async ({ next, request }) => {
    const url = new URL(request.url);
    const normalizedPath = url.pathname.replace(/\/+$/u, "") || "/";
    const destination = REDIRECTS.get(normalizedPath);

    if (destination !== undefined) {
      redirect({ href: destination, statusCode: 308, throw: true });
    }

    if (url.pathname !== normalizedPath) {
      redirect({
        href: `${normalizedPath}${url.search}`,
        statusCode: 308,
        throw: true,
      });
    }

    return await next();
  }
);

const withSecurityHeaders = <T extends { response: Response }>(result: T) => {
  for (const [name, value] of SECURITY_HEADERS) {
    result.response.headers.set(name, value);
  }

  return result;
};

const securityHeadersMiddleware = createMiddleware().server(async ({ next }) =>
  withSecurityHeaders(await next())
);

export const startInstance = createStart(() => ({
  requestMiddleware: [
    createCsrfMiddleware({
      filter: (context) => context.handlerType === "serverFn",
    }),
    redirectMiddleware,
    securityHeadersMiddleware,
  ],
}));
