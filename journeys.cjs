const { chromium } = require("playwright-core"),
  assert = require("node:assert");
(async () => {
  let b = await chromium.launch({
      channel: "chrome",
      args: ["--disable-webgl"],
    }),
    p = await b.newPage({
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
    });
  p.setDefaultTimeout(18000);
  let go = async (path) => {
      await p.goto("http://127.0.0.1:3100" + path);
      await p.waitForSelector("header");
    },
    click = (s) => p.getByText(s, { exact: true }).first().click(),
    fill = async (o) => {
      for (let [k, v] of Object.entries(o))
        await p.fill("form [name=" + k + "]", v);
    },
    db = () => p.evaluate(() => JSON.parse(localStorage.rc));
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  try {
    await go("/");
    await p.click("[aria-label=Menu]");
    await click("Find Creators");
    await p.waitForSelector(".listing");
    await p.fill("[name=q]", "Riya Sharma");
    assert.equal(await p.locator(".card").count(), 1);
    await p.click(".card [aria-label=Compare]");
    await p.click(".card [aria-label^=Save]");
    await p.fill("[name=q]", "");
    await p.selectOption("[aria-label=Sort]", "Price Low to High");
    await p.click(".card [aria-label=Compare]");
    await go("/compare");
    assert.equal(await p.locator(".comparison>.panel").count(), 2);
    console.log("mobile search and compare OK");
    await go("/register/creator");
    await p.getByLabel("Use browser-only demo account").check();
    await fill({
      name: "Test Creator",
      email: "new@example.test",
      phone: "9999999999",
      password: "dummy123",
      confirm: "dummy123",
    });
    await click("Continue");
    await p.locator("input[type=file]").first().setInputFiles("public/a3.webp");
    await p.waitForSelector(".drop img");
    await fill({
      city: "Pune",
      state: "Maharashtra",
      languages: "English",
      experience: "3",
      bio: "Filmmaker",
    });
    await click("Continue");
    await fill({ skills: "Editing", equipment: "Camera", price: "3200" });
    await click("Food & Restaurants");
    await click("Continue");
    await fill({ work: "Cafe shoot" });
    await p.locator("input[type=file]").first().setInputFiles("public/r0.mp4");
    await p.waitForSelector(".drop video");
    await click("Continue");
    await click("Complete registration");
    await p.waitForURL("**/creator/dashboard");
    assert.equal((await db()).creators.at(-1).name, "Test Creator");
    await go("/creator/portfolio");
    await p.waitForSelector(".mini video");
    console.log("creator onboarding and upload OK");
    await go("/creator/pricing");
    await click("Edit");
    await fill({ price: "3400" });
    await click("Save changes");
    assert.equal((await db()).creators.at(-1).packages[0].price, "3400");
    await go("/login");
    await click("Administrator");
    await p.waitForURL("**/admin/dashboard");
    await go("/admin/creators");
    await p.fill('[placeholder="Search records"]', "Test Creator");
    await click("Approve");
    assert.equal((await db()).creators.at(-1).status, "Approved");
    console.log("pricing and approval OK");
    for (let url of [
      "/",
      "/creators",
      "/creators/aarav-mehta",
      "/booking/0",
      "/creator/calendar",
      "/business/dashboard",
      "/admin/dashboard",
      "/creator/analytics",
      "/login",
      "/compare",
    ]) {
      if (
        url.endsWith("/calendar") ||
        url.endsWith("/dashboard") ||
        url.endsWith("/analytics")
      ) {
        let role = url.split("/")[1];
        await go("/login");
        await click(role === "admin" ? "Administrator" : role);
        await p.waitForURL("**/" + role + "/dashboard");
      }
      await go(url);
      if (/^\/(admin|business|creator)\//.test(url))
        await p.waitForSelector(".dash");
      await p.waitForTimeout(200);
      let w = await p.evaluate(() => document.body.scrollWidth);
      if (w > 390) console.log("overflow", url, w);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

