const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    const base = "http://127.0.0.1:3100";
    await p.goto(base + "/creators");
    await p.selectOption("select[name=city]", "Pune");
    await p.selectOption("[aria-label=Sort]", "Highest Rated");
    await p.waitForURL(/sort=/);
    await p.reload();
    assert.equal(await p.locator("select[name=city]").inputValue(), "Pune");
    assert.equal(
      await p.locator("[aria-label=Sort]").inputValue(),
      "Highest Rated",
    );
    console.log("filters passed");
    const url = base + "/booking/0?p=1&date=2031-12-18";
    await p.goto(url);
    await p.locator('form a[href^="/login"]').first().click();
    await p.getByText("business", { exact: true }).click();
    await p.waitForURL(url);
    await p.getByText("Continue", { exact: true }).click();
    assert.equal(await p.locator("[name=date]").inputValue(), "2031-12-18");
    console.log("booking return passed");
    for (const route of ["about", "contact", "privacy", "terms"]) {
      await p.goto(base + "/" + route);
      await p.waitForSelector("main h1");
      console.log(await p.locator("main h1").innerText());
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  } finally {
    await b.close();
  }
})();
