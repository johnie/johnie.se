import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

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

const LAZY_CONTENT_SCROLL_STEP_PX = 400;

const waitForRenderedFrame = async (page: Page) => {
  await page.evaluate(async () => {
    const { promise, resolve } = Promise.withResolvers<undefined>();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve(undefined);
      });
    });

    await promise;
  });
};

const scrollThroughLazyContent = async (page: Page, top = 0) => {
  const scrollHeight = await page.evaluate(() => document.body.scrollHeight);

  if (top >= scrollHeight) {
    return;
  }

  await page.evaluate((y) => {
    window.scrollTo(0, y);
  }, top);
  await waitForRenderedFrame(page);
  await scrollThroughLazyContent(page, top + LAZY_CONTENT_SCROLL_STEP_PX);
};

const waitForFontsAndImages = async (page: Page) => {
  await page.evaluate(async () => {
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
};

for (const path of PAGES) {
  for (const vp of VIEWPORTS) {
    test(`${path} @ ${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto(path, { waitUntil: "load" });
      await scrollThroughLazyContent(page);
      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });
      await waitForFontsAndImages(page);
      await waitForRenderedFrame(page);

      await expect(page).toHaveScreenshot({
        animations: "disabled",
        fullPage: true,
        maxDiffPixelRatio: 0.001,
      });
    });
  }
}
