const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true }),
    p = await b.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  let go = async (url) => {
      await p.goto("http://127.0.0.1:3100" + url);
      await p.waitForSelector("header");
    },
    click = (s) => p.getByText(s, { exact: true }).first().click(),
    wait = (ms) => p.waitForTimeout(ms);
  async function login(role) {
    await go("/login");
    await click(role === "admin" ? "Administrator" : role);
    await p.waitForURL("**/" + role + "/dashboard");
  }
  try {
    if (process.argv[2] !== "booking") {
      await go("/");
      await p.waitForFunction(
        () => document.querySelector(".phone video")?.currentTime > 0,
      );
      await wait(500);
      for (let width of [1440, 320, 375, 390, 430, 768, 1024, 1280, 1920]) {
        await p.setViewportSize({ width, height: 920 });
        await wait(250);
        console.log(
          width,
          await p.evaluate(() => [
            document.body.scrollWidth,
            document.querySelector(".hero").offsetHeight,
            !!document.querySelector("canvas"),
            document.querySelector("video")?.currentTime,
          ]),
        );
        if ([1440, 390, 768].includes(width))
          await p.screenshot({ path: "screen" + width + ".jpg" });
      }
      await p.locator(".galleryStage").scrollIntoViewIfNeeded();
      await p.locator(".gallery button").nth(2).click();
      await p.waitForFunction(
        () => document.querySelector("dialog video")?.currentTime > 0,
      );
      await p.keyboard.press("Escape");
      await p
        .locator(".galleryStage")
        .getByRole("button", { name: "Next", exact: true })
        .click();
      console.log("Deferred carousel opened, played, closed and advanced");
      if (!process.argv[2]) return;
      await p.setViewportSize({ width: 1280, height: 850 });
      for (let path of [
        "creators",
        "categories",
        "how-it-works",
        "login",
        "register",
        "register/creator",
        "register/business",
        "forgot-password",
        "compare",
        "creators/aarav-mehta",
        "booking/0",
        "booking/success",
        ...Object.entries({
          creator:
            "dashboard profile portfolio pricing bookings calendar analytics settings",
          business:
            "dashboard analytics discover bookings favourites profile settings",
          admin:
            "dashboard creators customers bookings categories reports settings",
        }).flatMap(([role, s]) => s.split(" ").map((x) => role + "/" + x)),
      ]) {
        if (path.endsWith("/dashboard")) await login(path.split("/")[0]);
        await go("/" + path);
        await p.waitForSelector(".skeleton", { state: "detached" });
        if (/^((admin|business|creator)\/)/.test(path))
          await p.waitForSelector(".dash");
        await wait(125);
        let check = await p.evaluate(() => [
          document.body.innerText.includes("404 ·"),
          document.body.scrollWidth,
        ]);
        if (check[0] || check[1] > 1280) console.log(path, check);
      }
      console.log("route sweep complete");
    }
    await login("business");
    await go("/booking/0");
    await click("Continue");
    for (let [k, v] of Object.entries({
      business: "Test Cafe",
      title: "QA project",
      description: "Shoot our cafe",
      date: "2030-04-04",
      time: "12:30",
      location: "Pune",
    }))
      await p.fill("form [name=" + k + "]", v);
    await p.selectOption("[name=industry]", { index: 1 });
    await click("Continue");
    for (let [k, v] of Object.entries({
      name: "QA Tester",
      email: "demo@example.test",
      phone: "9999999999",
    }))
      await p.fill("form [name=" + k + "]", v);
    await click("Continue");
    await click("Send booking request");
    await p.waitForSelector(".success");
    await click("View booking");
    await p.waitForSelector("dialog");
    await login("creator");
    await go("/creator/bookings");
    await click("QA project");
    for (let s of ["Accept", "Start project", "Mark completed"]) await click(s);
    for (let role of ["admin", "business"]) {
      await login(role);
      await go("/" + role + "/bookings");
      await p.locator(".request").first().getByText("Completed").waitFor();
      console.log(role, await p.locator(".request").first().innerText());
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
