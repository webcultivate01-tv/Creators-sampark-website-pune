const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  let browser = await chromium.launch({
      channel: "chrome",
      args: ["--disable-webgl"],
    }),
    p = await browser.newPage({ reducedMotion: "reduce" }),
    base = "http://127.0.0.1:3100",
    issues = [],
    errors = [];
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  const go = async (path) => {
      await p.goto(base + path);
      await p.waitForSelector("header");
    },
    click = (s) => p.getByText(s, { exact: true }).first().click(),
    login = async (role) => {
      await go("/login");
      await click(role === "admin" ? "Administrator" : role);
      await p.waitForURL("**/" + role + "/dashboard");
    };
  try {
    if (!process.argv.includes("--home")) {
      await go("/admin/dashboard");
      await p.getByText("Sign in to continue").waitFor();
      await go("/booking/success?id=invalid");
      await p.getByText("Booking not found").waitFor();
      await login("business");
      await go("/business/favourites");
      await p.waitForSelector(".card");
      assert.equal(await p.locator(".card").count(), 2);
      await p.selectOption(".account", "1");
      await p.waitForSelector(".card", { state: "detached" });
      await p.reload();
      await p.waitForSelector("header");
      assert.equal(await p.locator(".card").count(), 0);
      await p.selectOption(".account", "0");
      await p.waitForSelector(".card");
      await go("/business/bookings");
      await p.locator(".request").first().click();
      await click("Report a booking issue");
      await p.fill("[name=issue]", "Check deliverables");
      await click("Send to administrator");
      await p.keyboard.press("Escape");
      await login("admin");
      await go("/admin/reports");
      await p.fill("[name=reply]", "Reviewed");
      await click("Resolve issue");
      await p.getByText("Reviewed").first().waitFor();
      const download = p.waitForEvent("download");
      await click("Export CSV");
      assert((await download).suggestedFilename().endsWith(".csv"));
      console.log(
        "Guard, invalid ID, account separation, issue resolution and CSV OK",
      );
    }
    for (let path of process.argv.includes("--home")
      ? ["/"]
      : [
          "/",
          "/creators",
          "/creators/aarav-mehta",
          "/booking/0",
          "/login",
          "/register/business",
          "/creator/dashboard",
          "/creator/calendar",
          "/business/dashboard",
          "/admin/dashboard",
          "/admin/reports",
        ]) {
      if (path.endsWith("/dashboard")) await login(path.split("/")[1]);
      await go(path);
      await p.waitForSelector(".skeleton", { state: "detached" });
      if (/^\/(admin|business|creator)\//.test(path))
        await p.waitForSelector(".dash");
      for (let width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
        await p.setViewportSize({ width, height: 900 });
        await p.waitForTimeout(90);
        let size = await p.evaluate(() => document.documentElement.scrollWidth);
        if (size > width + 1) issues.push([path, width, size]);
      }
      await p.setViewportSize({ width: 1280, height: 900 });
      if (path === "/creator/dashboard")
        await p.screenshot({ path: "screenDashboard.jpg" });
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const result = await p.evaluate(async () => {
        let a = await window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        });
        return a.violations.map((v) => [
          v.id,
          v.nodes.length,
          v.nodes[0].target.join(","),
          v.nodes[0].failureSummary.slice(0, 200),
        ]);
      });
      console.log(path, JSON.stringify(result));
      if (result.length) issues.push([path, result.length, "axe violations"]);
    }
    console.log("Overflow", issues, "Errors", errors);
    assert(!issues.length && !errors.length);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
