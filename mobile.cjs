const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 740]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        isMobile: true,
        hasTouch: true,
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("http://127.0.0.1:3100/");
      await page.locator(".hero").first().waitFor();
      await page.evaluate(() =>
        window.scrollTo({
          top:
            document.querySelector(".hero").getBoundingClientRect().bottom -
            200,
          behavior: "instant",
        }),
      );
      const link = page
        .getByRole("link", { name: /View all creators/i })
        .first();
      await link.waitFor({ timeout: 15000 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await link.tap();
      await page.waitForURL("**/creators", { timeout: 15000 });
      assert.deepEqual(errors, []);
      console.log(width, "mobile discovery passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
