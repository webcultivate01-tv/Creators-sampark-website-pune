const { chromium } = require("playwright-core"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    p = await b.newPage({
      viewport: { width: 320, height: 880 },
      reducedMotion: "reduce",
    });
  p.setDefaultTimeout(15000);
  let go = async (path) => {
      await p.goto("http://127.0.0.1:3100" + path);
      await p.waitForSelector("header");
    },
    click = (s) => p.getByText(s, { exact: true }).first().click(),
    db = () => p.evaluate(() => JSON.parse(localStorage.rc));
  try {
    await go("/");
    await p.waitForTimeout(1000);
    await p.screenshot({ path: "screen320.jpg" });
    await go("/register/business");
    await p.getByLabel("Use browser-only demo account").check();
    await p.selectOption("[name=type]", "Business");
    await p.selectOption("[name=industry]", { index: 1 });
    for (let [k, v] of Object.entries({
      name: "Tester",
      business: "Pune Cafe",
      email: "cafe@example.test",
      phone: "9999999999",
      location: "Pune",
      password: "sample123",
      confirm: "sample123",
    }))
      await p.fill("form [name=" + k + "]", v);
    await click("Complete registration");
    await p.waitForURL("**/business/dashboard");
    assert.equal((await db()).customers.at(-1).business, "Pune Cafe");
    assert(!(await p.evaluate(() => localStorage.rc)).includes("sample123"));
    console.log("business signup OK");
    await go("/login");
    await p.getByLabel("Use browser-only demo account").check();
    const email = "cafe@example.test";
    await p.fill("form [name=email]", email);
    await p.fill("form [name=password]", "incorrect123");
    await p.click("form button.btn");
    await p.getByText(/Invalid password/).waitFor();
    await go("/forgot-password");
    await p.getByLabel("Use browser-only demo account").check();
    await p.fill("form [name=email]", email);
    for (let key of ["password", "confirm"])
      await p.fill("form [name=" + key + "]", "replace123");
    await p.click("form button.btn");
    await p.getByText(/Demo password reset/).waitFor();
    await go("/login");
    await p.getByLabel("Use browser-only demo account").check();
    await p.fill("form [name=email]", email);
    await p.fill("form [name=password]", "replace123");
    await p.click("form button.btn");
    await p.waitForURL("**/business/dashboard");
    console.log("Wrong password rejection and local password reset OK");
    await go("/login");
    await click("creator");
    await p.waitForURL("**/creator/dashboard");
    await go("/creator/calendar");
    await p.click('[aria-label="Next month"]');
    await p.locator(".calendar div button:first-child:enabled").last().click();
    assert.equal((await db()).creators[0].blocked.length, 1);
    const target = (await db()).creators[0].blocked[0];
    await p.locator(".calendar div button:first-child:enabled").last().click();
    await p.selectOption(".dash main label select", "T12");
    await p.locator(".calendar div button:first-child:enabled").last().click();
    assert.equal((await db()).creators[0].blocked[0], target + "T12");
    await go("/booking/0");
    await click("Continue");
    await p.fill("input[name=date]", target);
    await p.fill("input[name=time]", "12:30");
    await p.getByText(/Unavailable. Choose another hour/).waitFor();
    await p.fill("input[name=time]", "13:30");
    await p.getByText(/Times reserve.*Available/).waitFor();
    console.log(
      "Full-day blocking, hourly block and next-hour availability OK",
    );
    await go("/creators?cat=Food%20%26%20Restaurants");
    await p.click("[aria-label=Filters]");
    await p.locator("dialog input[type=number]").last().fill("2600");
    await p.locator("dialog .btn").click();
    await p.locator(".card .thumb").first().click();
    await p.waitForFunction(
      () => document.querySelector("dialog video")?.currentTime > 0,
    );
    console.log("category budget and playback OK");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
