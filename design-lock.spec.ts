import { expect, test } from "@playwright/test";

test.use({ baseURL: process.env.URL });

const PAGES = [
  "/",
  "/about",
  "/writing",
  "/writing/the-vault-that-thinks-with-you",
  "/uses",
  "/til",
];

const VIEWPORTS = [
  { height: 844, width: 390 },
  { height: 900, width: 1440 },
];

for (const path of PAGES) {
  for (const vp of VIEWPORTS) {
    test(`${path} @ ${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto(path, { waitUntil: "networkidle" });
      // Scroll to trigger lazy content, then wait for fonts and images.
      await page.evaluate(async () => {
        const stepScroll = async (y: number): Promise<void> => {
          if (y >= document.body.scrollHeight) {
            return;
          }

          window.scrollTo(0, y);

          const { promise, resolve } = Promise.withResolvers<undefined>();
          setTimeout(() => {
            resolve(undefined);
          }, 100);
          await promise;
          await stepScroll(y + 400);
        };

        await stepScroll(0);
        window.scrollTo(0, 0);
        await document.fonts.ready;
        const pendingImages: Promise<undefined>[] = [];

        for (const img of document.images) {
          if (!img.complete) {
            const { promise, resolve } = Promise.withResolvers<undefined>();

            const done = () => {
              resolve(undefined);
            };

            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
            pendingImages.push(promise);
          }
        }

        await Promise.all(pendingImages);
      });
      await expect(page).toHaveScreenshot({
        animations: "disabled",
        fullPage: true,
        maxDiffPixelRatio: 0.001,
      });
    });
  }
}
