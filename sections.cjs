const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--disable-webgl"],
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(10000);
    await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000/");
    await page.waitForSelector(".cats");
    await page.locator(".galleryStage").scrollIntoViewIfNeeded();
    await page.waitForSelector(".gallery button:visible");
    const failures = [];
    for (const [width, height] of [
      [1536, 729],
      [1920, 911],
      [1280, 600],
      [1090, 680],
      [1024, 768],
      [860, 700],
      [768, 900],
      [600, 800],
      [390, 844],
      [375, 667],
      [360, 740],
      [320, 568],
      [1024, 600],
      [768, 600],
      [600, 690],
      [430, 932],
      [1366, 650],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const sizes = [];
      for (const block of await page.locator(".hero,section.wrap").all()) {
        await block.scrollIntoViewIfNeeded();
        await page.waitForTimeout(60);
        const result = await block.evaluate((el) => {
          const box = el.getBoundingClientRect(),
            header = document.querySelector("header").offsetHeight;
          const out = [
            ...el.querySelectorAll(
              ".card,.cats a,.gallery button,.float,.phone,.panel,.tabs,.steps,.stats,.search,.ctas",
            ),
          ]
            .filter((c) => {
              const r = c.getBoundingClientRect();
              return (
                r.width &&
                (r.left < box.left - 2 ||
                  r.right > box.right + 2 ||
                  r.bottom > box.bottom + 2 ||
                  r.top < box.top - 2)
              );
            })
            .map((c) => c.className || c.tagName);
          return {
            height: Math.ceil(box.height),
            over: Math.ceil(box.height) + header - innerHeight,
            out,
          };
        });
        sizes.push(result.height);
        if (result.over > 1 || result.out.length)
          failures.push([width, sizes.length, result]);
      }
      console.log(width, sizes.join(","));
      if (width === 390) {
        for (const [wrapper, item] of [
          ["section:has(.cats)", ".cats a"],
          [".featured", ".card"],
          [".galleryStage", ".gallery button:visible"],
        ]) {
          const section = page.locator(wrapper),
            first = section.locator(item).first();
          await first.scrollIntoViewIfNeeded();
          const label = () =>
            first.evaluate(
              (el) => el.getAttribute("aria-label") || el.textContent,
            );
          const title = await label();
          await section
            .getByRole("button", { name: "Next", exact: true })
            .click();
          await page.waitForTimeout(250);
          assert.notEqual(await label(), title);
          await section
            .getByRole("button", { name: "Previous", exact: true })
            .click();
          assert.equal(await label(), title);
        }
      }
    }
    console.log(JSON.stringify(failures));
    assert.equal(failures.length, 0);
  } finally {
    await browser.close();
  }
})();
