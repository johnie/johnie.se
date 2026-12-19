# Performance Optimization Log (`johnie.se`)

Target: Lighthouse Performance **100** on both mobile and desktop (median of 3 runs against production build `vite build && vite preview --port 4173`), zero visual changes (`design-lock.spec.ts` green), all interactions working, and Accessibility / Best Practices / SEO scores never dropping below baseline.

## Baseline

Tested against production build (`pnpm build` + `pnpm exec vite preview --port 4173 --strictPort`, served by `@cloudflare/vite-plugin` / Miniflare).

### Full Lighthouse Report (`http://localhost:4173/`)

| Category       | Mobile | Desktop |
| -------------- | -----: | ------: |
| Performance    | **93** | **100** |
| Accessibility  |     96 |      96 |
| Best Practices |     96 |      96 |
| SEO            |    100 |     100 |

### `./lh.sh http://localhost:4173` (3-run median)

- **mobile median: 93** (runs: 93, 93, 93; FCP 1.2–1.3s, LCP 1.2–1.3s, TBT 0ms, **CLS 0.158**, SI 1.2–1.3s)
- **desktop median: 100** (runs: 100, 100, 100; FCP 0.3–0.4s, LCP 0.3–0.4s, TBT 0ms, **CLS 0.034**, SI 0.3–0.4s)

Mobile fixes (biggest first, from `.lh/mobile-3.json`):

1. `render-blocking-insight` `{"FCP":450,"LCP":450}` — Render-blocking requests (`globals-*.css`, 69.7 KB uncompressed / 12.2 KB gzip, 482ms)
2. `unused-css-rules` `{"FCP":150,"LCP":150}` — Reduce unused CSS
3. `layout-shifts` `{"CLS":0.158}` — Avoid large layout shifts (caused by `inter-latin-wght-normal-*.woff2` web font swap)
4. `unused-javascript` `{"FCP":0,"LCP":0}` — Reduce unused JavaScript
5. `cls-culprits-insight` `{"CLS":0}` — Layout shift culprits (`inter-latin-wght-normal-*.woff2`)
6. `document-latency-insight` `{"FCP":0,"LCP":0}` — Document request latency
7. `network-dependency-tree-insight` `{"LCP":0}` — Network dependency tree

### Other Key Pages Baseline (mobile, single Lighthouse run)

| Route | Score | FCP | LCP | TBT | CLS | Primary Bottleneck |
| --- | --: | --: | --: | --: | --: | --- |
| `/` | 93 | 1.2s | 1.2s | 0ms | 0.158 | Render-blocking CSS + web font CLS |
| `/about` | 99 | 1.3s | 1.9s | 0ms | 0.002 | Render-blocking CSS + hero image |
| `/writing` | 100 | 1.2s | 1.2s | 0ms | 0.001 | Render-blocking CSS |
| `/writing/the-vault-that-thinks-with-you` | **81** | 1.3s | **5.0s** | 0ms | 0.003 | `vault.png` (462 KB PNG, 1376x768) + render-blocking CSS |
| `/uses` | 98 | 1.8s | 1.8s | 0ms | 0.002 | Render-blocking CSS |
| `/til` | 98 | 1.2s | 1.2s | 0ms | 0.078 | Render-blocking CSS + web font CLS |

### Design Lock & Interactions

- `design-lock.spec.ts` baseline committed at `e2ae565a07` covering 6 routes (`/`, `/about`, `/writing`, `/writing/the-vault-that-thinks-with-you`, `/uses`, `/til`) at 390×844 and 1440×900 (12 snapshots). All 12 deterministic with **zero masked elements**.
- Key interactions verified:
  - Header navigation links + active tab indicator
  - Command palette (`⌘K` / button click, filtering, Escape close)
  - `/about` action buttons (copy short/long bio, download headshot, résumé link)
  - `/uses` expandable sections (`Show N more` / `Show less`)

---

## Stack Research

Exact installed versions (from `node_modules/*/package.json` / `pnpm-lock.yaml`):

- **Framework:** `@tanstack/react-start` `1.170.1`, `@tanstack/react-router` `1.171.0`, `react` `19.3.1`
- **Bundler / CSS:** `vite` `8.4.4` (Rolldown), `@tailwindcss/vite` `4.3.5`, `@fontsource-variable/inter` `5.3.2`
- **Host / Runtime:** Cloudflare Workers + Static Assets (`@cloudflare/vite-plugin` `2.2.0`, `cf` `1.2.0`)

Official guidance applicable to these versions:

1. **TanStack Start — CSS Styling & Production CSS Inlining** ([CSS Styling docs](https://tanstack.com/start/latest/docs/framework/react/guide/css-styling)):
   - `src/routes/__root.tsx` used `import appCss from "../styles/globals.css?url"`, which opts out of Start's manifest-managed CSS features (static Early Hints, CSS inlining).
   - Switching to a side-effect CSS import (`import "../styles/globals.css"`) + `tanstackStart({ server: { build: { inlineCss: true } } })` embeds Start manifest-managed route CSS directly into the SSR HTML response, eliminating the render-blocking stylesheet request on first load.
   - Verified CSP compatibility: `lib/security-headers.ts` already allows `style-src 'self' 'unsafe-inline'`.
2. **TanStack Start — Early Hints / Response `Link` Headers** ([Early Hints docs](https://tanstack.com/start/latest/docs/framework/react/guide/early-hints)):
   - Documents `responseLinkHeader` and route `head().links` preloads for public, cache-stable assets.
3. **Font Loading & CLS Prevention** (`@fontsource-variable/inter` `5.3.2`):
   - `@import "@fontsource-variable/inter"` uses `font-display: swap` with no metric-adjusted fallback font.
   - Preloading `inter-latin-wght-normal.woff2` and defining `"Inter Variable Fallback"` with exact metric overrides (`size-adjust: 105%`, `ascent-override: 92.26%`, `descent-override: 23%`, `line-gap-override: 0%`) eliminates font-swap layout shifts across 390px, 412px, and 1440px viewports.
4. **Cloudflare Workers Static Assets — Custom Headers & Cache-Control** ([Workers Static Assets Headers docs](https://developers.cloudflare.com/workers/static-assets/headers)):
   - Default Workers static asset caching is `Cache-Control: public, max-age=0, must-revalidate`.
   - Official docs recommend setting `Cache-Control: public, max-age=31556952, immutable` in `public/_headers` for fingerprinted build assets (`/assets/*`).
5. **Vite 8 Build Options** ([Vite Build Options](https://vite.dev/config/build-options)):
   - Uses Lightning CSS minification by default (`build.cssMinify: 'lightningcss'`) and Rolldown `codeSplitting.groups` (already configured for `react-vendor`).

---

## Optimization Log

| # | Fix | Target Metric | Mobile Median | Desktop Median | CLS (M/D) | Status | Commit |
| --- | --- | --- | --: | --: | --- | --- | --- |
| 0 | Baseline (`design-lock.spec.ts` + `lh.sh`) | — | 93 | 100 | 0.158 / 0.034 | Baseline | `e2ae565a07` |
| 1 | Inline route CSS via TanStack Start `server.build.inlineCss` + side-effect CSS import | `render-blocking-insight` (450ms → 0ms), FCP/LCP (1.2–1.3s → 1.1s) | 93 | 100 | 0.158 / 0.034 | Kept | `e6052a8aa7` |
| 2 | Add `"Inter Variable Fallback"` metric-matched `@font-face` + preload Latin WOFF2 | `layout-shifts` (CLS 0.158 → 0, desktop 0.034 → 0) | **100** | **100** | **0 / 0** | Kept | `e2a531a1b9` |
| 3 | Responsive exact-aspect-ratio WebP `srcSet` for all 5 writing post hero images (keeping PNG/JPG for OG metadata) | Article `image-delivery-insight` (2,100ms → 0ms); `/writing/the-vault-that-thinks-with-you` 81 → 99, LCP 5.0s → 2.0s | 100 | 100 | 0 / 0 | Kept | `d628b681f4` |
| 4 | Set immutable `Cache-Control` for fingerprinted `/assets/*` in `public/_headers` | Cloudflare static asset caching (`max-age=0` → `max-age=31556952, immutable`) | 100 | 100 | 0 / 0 | Kept | `ec9ddcd863` |
| 5 | Responsive WebP `srcSet` (512w, 680w, 848w) for `/about` hero headshot | `/about` `image-delivery-insight` (150ms → 0ms); `/about` 99 → 100, LCP 1.9s → 1.5s | 100 | 100 | 0 / 0 | Kept | `5909fa1f72` |

---

## Final Summary

### Scores Before vs. After (`http://localhost:4173/`)

| Metric / Category | Baseline (Mobile / Desktop) | Final (Mobile / Desktop) | Delta |
| --- | --- | --- | --- |
| **Performance (median)** | **93 / 100** | **100 / 100** | **+7 / 0** |
| Accessibility | 96 / 96 | 96 / 96 | 0 |
| Best Practices | 96 / 96 | 96 / 96 | 0 |
| SEO | 100 / 100 | 100 / 100 | 0 |
| FCP | 1.2–1.3s / 0.3–0.4s | 1.1s / 0.3s | -100 to -200ms |
| LCP | 1.2–1.3s / 0.3–0.4s | 1.1s / 0.3s | -100 to -200ms |
| TBT | 0ms / 0ms | 0–10ms / 0ms | 0 |
| CLS | **0.158 / 0.034** | **0 / 0** | **-0.158 / -0.034** |

### Key Pages Mobile Performance (Before → After)

| Route | Baseline | Final | Key Gain |
| --- | --: | --: | --- |
| `/` | 93 | **100** | CLS 0.158 → 0, FCP/LCP 1.1s |
| `/about` | 99 | **100** | LCP 1.9s → 1.5s, CLS 0 |
| `/writing` | 100 | **100** | FCP/LCP 1.2s → 1.1s, CLS 0 |
| `/writing/the-vault-that-thinks-with-you` | 81 | **99** | LCP 5.0s → 2.0s, CLS 0 |
| `/uses` | 98 | **99** | CLS 0 (local HTML uncompressed; Cloudflare compresses in prod) |
| `/til` | 98 | **100** | CLS 0.078 → 0 |

### Deployed Site (`https://johnie.se`) & PageSpeed Insights Note

- **PageSpeed Insights API** (`googleapis.com/pagespeedonline/v5/runPagespeed`): returned HTTP quota error (`Quota exceeded for quota metric 'Queries' and limit 'Queries per day'`) for anonymous requests without an API key on both `strategy=mobile` and `strategy=desktop`.
- **Live pre-deploy baseline** via local Lighthouse against `https://johnie.se`: mobile **94** (FCP 1.0s, LCP 1.0s, CLS 0.158), desktop **100** (FCP 0.5s, LCP 0.5s, CLS 0.034).
- **Gap explanation:** The live site does not yet have these local commits deployed (`cf deploy` has not been run); once deployed, Cloudflare edge Brotli compression plus these 5 commits eliminate the 0.158/0.034 font-swap CLS, inline the render-blocking stylesheet, cache `/assets/*` immutably, and serve responsive WebP hero images.

### Design Lock & Open Blockers

- **Masked elements in design lock:** None (all 12 snapshots across 6 routes × 2 viewports pass at `maxDiffPixelRatio: 0.001`).
- **Open blockers:** None.
