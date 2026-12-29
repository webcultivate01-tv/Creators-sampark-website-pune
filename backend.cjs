const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { spawn, execFileSync } = require("node:child_process"),
  { once } = require("node:events");
const port = Number(process.env.RC_TEST_PORT || 3197),
  base = "http://127.0.0.1:" + port;
const home = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "rc-test-")),
  env = { ...process.env, RC_HOME: home, RC_MAIL_QUEUE: "preview" };
let server, browser;
async function start() {
  server = spawn(
    process.execPath,
    [
      require.resolve("next/dist/bin/next"),
      "start",
      "-p",
      String(port),
      "-H",
      "127.0.0.1",
    ],
    { env, stdio: "inherit", windowsHide: true },
  );
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error("Test server exited");
    await new Promise((r) => setTimeout(r, 250));
    try {
      const res = await fetch(base + "/api/workspace");
      if (res.ok && fs.existsSync(path.join(home, "admin.txt"))) return;
    } catch {}
  }
  throw Error("Isolated database did not open");
}
async function stop() {
  if (server && server.exitCode === null) {
    const exit = once(server, "exit");
    server.kill();
    await exit;
  }
}
async function user() {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => console.error("Browser error", e.message));
  const go = async (url) => {
    await p.goto(base + url);
    await p.waitForSelector("header");
    await p.waitForSelector(".skeleton", { state: "detached" });
  };
  const post = async (body, expected = 200) => {
    const r = await p.request.post(base + "/api/workspace", {
      data: body,
      headers: { "x-reelconnect": "1", Origin: base },
    });
    assert.equal(r.status(), expected, await r.text());
    return r.json();
  };
  const state = async () =>
    (await (await p.request.get(base + "/api/workspace")).json()).account;
  const fill = async (data) => {
    for (const [k, v] of Object.entries(data))
      await p.fill("form [name=" + k + "]", v);
  };
  const click = (s) => p.getByText(s, { exact: true }).first().click();
  return { p, go, post, state, fill, click };
}
(async () => {
  await start();
  browser = await chromium.launch({ channel: "chrome" });
  const c = await user(),
    a = await user(),
    b = await user(),
    other = await user();
  let [email, password] = fs
    .readFileSync(path.join(home, "admin.txt"), "utf8")
    .trim()
    .split(/\s+/);
  await a.post({ action: "login", email, password });
  await other.go("/contact");
  await other.fill({
    name: "Test",
    email: "demo@studio.test",
    message: "Local support test",
  });
  await other.click("Send to administrator");
  await other.p.getByText(/Message saved/).waitFor();
  assert.equal((await a.state()).messages[0].message, "Local support test");
  await other.post(
    { action: "moderate", kind: "creator", id: 0, status: "Suspended" },
    401,
  );
  const pass = "Dummy.local.231";
  await c.go("/register/creator");
  await c.fill({
    name: "Studio Test",
    email: "creator@studio.test",
    password: pass,
    confirm: pass,
    phone: "9999999999",
  });
  await c.click("Continue");
  await c.p.locator("input[type=file]").first().setInputFiles("public/a3.webp");
  await c.p.waitForSelector(".drop img");
  await c.fill({
    city: "Pune",
    state: "Maharashtra",
    languages: "Hindi",
    experience: "3",
    bio: "Independent films",
  });
  await c.click("Continue");
  await c.fill({ price: "3500", skills: "Editing", equipment: "Camera" });
  await c.click("Food & Restaurants");
  await c.click("Continue");
  await c.fill({ work: "Dinner" });
  await c.p.locator("input[type=file]").first().setInputFiles("public/r0.mp4");
  await c.p.waitForSelector(".drop video");
  await c.click("Continue");
  await c.click("Complete registration");
  await c.p.waitForURL("**/creator/dashboard");
  const cid = (await c.state()).cid;
  assert.equal((await c.state()).creators[cid].status, "Pending");
  const directory = async () =>
    (
      await (
        await other.p.request.get(base + "/api/workspace?directory=1")
      ).json()
    ).directory;
  assert.equal((await directory()).creators[cid].name, undefined);
  await a.go("/admin/creators");
  await a.p.fill('[placeholder="Search records"]', "Studio Test");
  const saved = a.p.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") && r.request().method() === "POST",
  );
  await a.click("Approve");
  assert((await saved).ok());
  const listing = await directory(),
    profile = listing.creators[cid];
  assert.equal(profile.name, "Studio Test");
  assert.equal(profile.email, undefined);
  assert.equal(profile.phone, undefined);
  assert.equal(listing.bookings, undefined);
  assert.equal(listing.customers, undefined);
  await other.go("/creators?q=Studio%20Test");
  await other.p.locator(".card .identity").first().click();
  await other.p.selectOption("[aria-label=Package]", "1");
  await other.p.fill("input[type=date]", "2031-12-18");
  await other.click("Book Creator");
  await other.click("Sign in as a business");
  await other.p.getByText("Welcome back").waitFor();
  assert.equal(
    await other.p.locator("form").getByText("Demo access").count(),
    0,
  );
  console.log(
    "Public listing, contact privacy and registered booking gate passed",
  );
  console.log("Creator registration, media and administrator approval passed");
  await c.go("/creator/settings");
  const prefSaved = c.p.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") && r.request().method() === "POST",
  );
  await c.p.getByLabel("Booking email updates").check();
  assert((await prefSaved).ok());
  await b.go("/register/business");
  await b.p.selectOption("[name=type]", "Business");
  await b.p.selectOption("[name=industry]", { index: 1 });
  await b.fill({
    name: "Sam",
    business: "Test cafe",
    email: "buyer@studio.test",
    password: pass,
    confirm: pass,
    phone: "8888888888",
    location: "Pune",
  });
  await b.click("Complete registration");
  await b.p.waitForURL("**/business/dashboard");
  const state = await b.state(),
    actor = "business:" + state.bid;
  await other.fill({ email: "buyer@studio.test", password: pass });
  await other.p
    .locator("form button[type=submit],form button.btn")
    .last()
    .click();
  await other.p.waitForURL("**/booking/" + cid + "?p=1&date=2031-12-18");
  await other.p.waitForSelector(".bookingProgress");
  await other.post({ action: "logout" });
  assert.equal(state.creators[cid].email, undefined);
  const media = state.creators[cid].items[0].video;
  assert.equal(
    (
      await b.p.request.get(base + media, { headers: { Range: "bytes=0-40" } })
    ).status(),
    206,
  );
  await b.go("/creators/creator-" + cid);
  await b.p.locator(".thumb").first().click();
  await b.p.waitForFunction(
    () => document.querySelector("dialog video")?.currentTime > 0,
  );
  await b.p.keyboard.press("Escape");
  await b.click("Book Creator");
  await b.click("Continue");
  const project = {
    business: "Test cafe",
    industry: "Other",
    title: "Launch campaign",
    description: "Dinner",
    date: "2031-12-12",
    time: "13:30",
    location: "Pune",
    name: "Sam",
    email: "buyer@studio.test",
    phone: "8888888888",
    reels: 1,
    budget: 3500,
  };
  await b.fill({
    business: project.business,
    title: project.title,
    description: project.description,
    date: project.date,
    time: project.time,
    location: project.location,
  });
  await b.p.selectOption("[name=industry]", { index: 1 });
  await b.p.selectOption("[name=duration]", "3");
  await b.p.getByText(/Draft saved in this tab/).waitFor();
  await b.p.reload();
  await b.click("Resume draft");
  assert.equal(await b.p.inputValue("[name=duration]"), "3");
  assert.equal(await b.p.inputValue("[name=title]"), project.title);
  await b.p.selectOption("[name=duration]", "1");
  await b.click("Continue");
  await b.fill({
    name: project.name,
    email: project.email,
    phone: project.phone,
  });
  await b.click("Continue");
  await b.click("Send booking request");
  await b.p.waitForSelector(".success");
  assert.equal(
    await b.p.evaluate(() =>
      Object.keys(sessionStorage).some((k) => k.startsWith("cs-shoot:")),
    ),
    false,
  );
  const inbox = (await c.state()).mail;
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].state, "preview");
  assert(inbox[0].body.includes(project.title));
  assert.equal((await b.state()).mail.length, 0);
  assert.equal((await a.state()).mail.length, 0);
  console.log("Email opt-in, booking preview and account isolation passed");
  const id = (await b.state()).bookings[0].id;
  const book = {
    actor,
    requestId: crypto.randomUUID(),
    quote: {
      name: "Basic",
      price: 3500,
      reels: 1,
      days: 3,
      revisions: 1,
      details: "15–30 seconds • Edited reel",
    },
    action: "book",
    project,
    cid,
    packageIndex: 0,
    price: 3500,
  };
  await b.post({ ...book, price: 1 }, 409);
  await b.post({ ...book, quote: { ...book.quote, days: 4 } }, 409);
  await b.post({ ...book, project: { ...project, date: "2020-01-01" } }, 400);
  const second = await b.post(book);
  assert.equal((await b.post(book)).id, second.id);
  await b.post(
    { ...book, project: { ...project, title: "Edited on retry" } },
    409,
  );
  console.log("Stale quote, past date and duplicate retry checks passed");
  await stop();
  await start();
  assert.equal((await c.state()).bookings.length, 2);
  await other.post({
    action: "register",
    role: "business",
    email: "other@studio.test",
    password: pass,
    phone: "7777777777",
    type: "Individual",
    name: "Other",
    industry: "Other",
    location: "Pune",
  });
  const stranger = await other.state();
  assert.equal(stranger.bookings.length, 0);
  await other.post(
    {
      action: "transition",
      id,
      actor: "business:" + stranger.bid,
      from: "Pending",
      status: "Cancelled",
    },
    404,
  );
  await b.post(
    { action: "transition", actor, id, from: "Pending", status: "Accepted" },
    403,
  );
  await b.post(
    { actor, action: "moderate", kind: "creator", id: cid, status: "Approved" },
    403,
  );
  console.log(
    "Restart persistence, cross-account isolation and server pricing passed",
  );
  const accept = (id) =>
    c.post({
      action: "transition",
      actor: "creator:" + cid,
      id,
      status: "Accepted",
      from: "Pending",
    });
  await accept(id);
  await c.post(
    {
      action: "transition",
      actor: "creator:" + cid,
      id: second.id,
      status: "Accepted",
      from: "Pending",
    },
    409,
  );
  assert.equal((await b.post(book)).id, second.id);
  await b.post({ ...book, requestId: crypto.randomUUID() }, 409);
  for (const [time, duration, status] of [
    ["11:31", 2, 409],
    ["14:29", 1, 409],
    ["23:30", 2, 400],
    ["09:00", 9, 400],
  ]) {
    await b.post(
      {
        ...book,
        requestId: crypto.randomUUID(),
        project: { ...project, time, duration },
      },
      status,
    );
  }
  const third = await b.post({
    ...book,
    requestId: crypto.randomUUID(),
    project: { ...project, time: "14:30", duration: 3 },
  });
  await accept(third.id);
  await b.post(
    {
      ...book,
      requestId: crypto.randomUUID(),
      project: { ...project, time: "17:29" },
    },
    409,
  );
  console.log(
    "Draft recovery, cleanup, multi-hour overlap and adjacent shoots passed",
  );
  const move = {
    action: "reschedule",
    actor,
    id: third.id,
    from: "Accepted",
    previousDate: project.date,
    previousTime: "14:30",
    date: "2031-12-14",
    time: "15:30",
  };
  assert.equal((await b.state()).messages, undefined);
  await other.post({ ...move, actor: "business:" + stranger.bid }, 404);
  await b.post({ ...move, date: project.date, time: project.time }, 409);
  await b.post({ ...move, date: "2000-01-01" }, 400);
  await b.go("/business/bookings?id=" + third.id);
  await b.click("Reschedule shoot");
  await b.p.fill("dialog input[name=date]", move.date);
  await b.p.fill("dialog input[name=time]", move.time);
  const res = b.p.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") && r.request().method() === "POST",
  );
  await b.click("Request new time");
  assert((await res).ok());
  const moved = (await c.state()).bookings.find((x) => x.id === third.id);
  assert.equal(moved.duration, 3);
  assert.equal(moved.status, "Pending");
  assert.equal(moved.delivery, "2031-12-17");
  await b.post(move, 409);
  const approval = {
    action: "transition",
    actor: "creator:" + cid,
    id: third.id,
    from: "Pending",
    status: "Accepted",
  };
  await c.post(approval, 409);
  await c.post({ ...approval, scheduleVersion: 1 });
  await b.post(
    {
      ...book,
      requestId: crypto.randomUUID(),
      project: { ...project, date: move.date, time: "15:55" },
    },
    409,
  );
  console.log("Rescheduling, slot indexes, approval and contact inbox passed");
  await b.post({
    action: "transition",
    actor,
    id: third.id,
    scheduleVersion: 1,
    from: "Accepted",
    status: "Cancelled",
  });
  await c.post({
    action: "transition",
    actor: "creator:" + cid,
    id: second.id,
    from: "Pending",
    status: "Rejected",
  });
  const custom = await b.post({
    ...book,
    requestId: crypto.randomUUID(),
    project: { ...project, time: "14:45", budget: 6000, reels: 2 },
    quote: null,
    packageIndex: 3,
    price: 6000,
  });
  assert.equal(
    (await b.state()).bookings.find((b) => b.id === custom.id).package,
    "Custom",
  );
  const proposal = {
    action: "project",
    id: custom.id,
    actor: "creator:" + cid,
    kind: "propose",
    price: 6700,
    revisions: 1,
    days: 4,
    note: "Two edited reels",
    version: 0,
    scheduleVersion: 0,
    from: "Pending",
  };
  await c.post(proposal);
  await b.post({ ...proposal, actor, kind: "agree", version: 1 });
  assert.equal(
    (await b.state()).bookings.find((x) => x.id === custom.id).price,
    6700,
  );
  await b.post({
    action: "transition",
    actor,
    id: custom.id,
    from: "Pending",
    status: "Cancelled",
  });
  console.log(
    "Custom request, rejection, cancellation and released slot passed",
  );
  await c.go("/creator/bookings?id=" + id);
  for (const label of ["Start project"]) {
    const response = c.p.waitForResponse(
      (r) =>
        r.url().endsWith("/api/workspace") && r.request().method() === "POST",
    );
    await c.click(label);
    assert((await response).ok());
  }
  const update = {
    action: "project",
    actor,
    id,
    version: 0,
    scheduleVersion: 0,
    from: "In Progress",
    kind: "message",
    note: "First cut please",
  };
  await other.post({ ...update, actor: "business:" + stranger.bid }, 404);
  await c.go("/creator/dashboard");
  await c.p.getByRole("button", { name: /^Alerts/ }).click();
  await c.click("Messages");
  await b.post(update);
  const openThread = c.p.getByRole("button", { name: "Open conversation" });
  await openThread.waitFor();
  const alert = (await c.state()).events.find((e) => e.kind === "message");
  assert.equal(alert.bookingId, id);
  assert(
    !(await other.state()).events.some((e) => e.eventId === alert.eventId),
  );
  const denied = await other.p.request.get(base + "/api/workspace?alerts=1", {
    headers: { "x-account": "creator:" + cid },
  });
  assert.equal(denied.status(), 403);
  const savedRead = c.p.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") && r.request().method() === "POST",
  );
  await openThread.click();
  assert((await savedRead).ok());
  await c.p.getByText("First cut please", { exact: true }).waitFor();
  await c.go("/creator/dashboard");
  await c.p.getByRole("button", { name: /^Alerts/ }).click();
  await c.click("Messages");
  await c.p.locator('.alertItem[data-new="false"]').waitFor();
  console.log(
    "Live message alerts, private access, conversation opening and read persistence passed",
  );
  await c.go("/creator/bookings?id=" + id);
  await b.post(update, 409);
  const send = {
    ...update,
    actor: "creator:" + cid,
    kind: "deliver",
    url: "https://example.test/reel",
    version: 1,
  };
  await c.post({ ...send, url: "file:///invalid" }, 409);
  await c.post(send);
  await c.post(
    {
      action: "transition",
      actor: send.actor,
      id,
      from: "In Progress",
      status: "Completed",
    },
    409,
  );
  await b.post({ ...update, version: 2, kind: "revise", note: "Trim intro" });
  await b.go("/business/bookings?id=" + id);
  await b.p.getByText("Trim intro").waitFor();
  const draft = b.p.locator(".project textarea[name=note]").first();
  await draft.fill("Thanks for the changes");
  await c.go("/creator/bookings?id=" + id);
  await c.p.locator(".project select").selectOption("file");
  await c.p.locator(".project input[type=file]").setInputFiles("public/r0.mp4");
  await c.click("Submit delivery");
  const download = b.p.getByText("Download delivered reel");
  await download.waitFor();
  assert.equal(await draft.inputValue(), "Thanks for the changes");
  const link = base + (await download.getAttribute("href"));
  const video = await b.p.request.get(link);
  assert.equal(video.status(), 200);
  assert((await video.body()).equals(fs.readFileSync("public/r0.mp4")));
  assert.equal((await other.p.request.get(link)).status(), 404);
  assert.equal((await a.p.request.get(link)).status(), 200);
  assert.equal((await c.p.request.get(link)).status(), 200);
  console.log(
    "Automatic updates, draft retention and private video delivery passed",
  );
  await b.post({ ...update, version: 4, kind: "revise" }, 409);
  await b.go("/business/bookings?id=" + id);
  await b.p.getByText("Trim intro").waitFor();
  const approvalResponse = () =>
    b.p.waitForResponse(
      (r) =>
        r.url().endsWith("/api/workspace") && r.request().method() === "POST",
    );
  const checkout = { action: "demoCheckout", id, actor, amount: 3500 };
  await b.post(checkout, 409);
  const approved = approvalResponse();
  await b.click("Approve and complete");
  assert((await approved).ok());
  console.log("Messages, quotes, revisions and delivery approval passed");
  for (const viewer of [a, b, c])
    assert.equal(
      (await viewer.state()).bookings.find((x) => x.id === id).status,
      "Completed",
    );
  await b.post({ ...checkout, amount: 1 }, 409);
  await other.post({ ...checkout, actor: "business:" + stranger.bid }, 404);
  await c.post({ ...checkout, actor: "creator:" + cid }, 403);
  await b.p.setViewportSize({ width: 375, height: 740 });
  await b.click("Review demo checkout");
  await b.click("Confirm demo checkout");
  await b.p.getByText("Demo receipt", { exact: true }).waitFor();
  const receipt = (await b.state()).bookings.find(
    (row) => row.id === id,
  ).demoReceipt;
  assert.equal(receipt.amount, 3500);
  assert.equal((await b.post(checkout)).id, receipt.id);
  assert.equal(
    (await c.state()).bookings.find((row) => row.id === id).demoReceipt.id,
    receipt.id,
  );
  assert(
    await b.p
      .locator(".demoCheckout")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  const popup = b.p.waitForEvent("popup");
  await b.click("Print or save as PDF");
  const paper = await popup;
  assert((await paper.locator("body").innerText()).includes(receipt.id));
  await paper.close();
  console.log(
    "Demo checkout, duplicate prevention, mobile receipt and print preview passed",
  );
  const review = {
    action: "review",
    id,
    actor,
    rating: 5,
    text: "Delivered on time",
  };
  await b.post(review);
  await b.post(review, 403);
  const completed = (await b.state()).bookings.find((x) => x.id === id);
  assert.equal(completed.delivery, "2031-12-15");
  assert.deepEqual(completed.quote, book.quote);
  assert.equal((await c.state()).creators[cid].reviews.length, 1);
  console.log(
    "Immutable package summary, delivery date and duplicate review prevention passed",
  );
  await b.post({ action: "logout" });
  assert.equal(await b.state(), null);
  const buyer = { email: project.email, password: pass, action: "login" };
  await b.post({ ...buyer, password: "WrongPassword" }, 401);
  await b.post(buyer);
  const code = execFileSync(
    process.execPath,
    ["scripts/reset.mjs", buyer.email],
    { env, encoding: "utf8", windowsHide: true },
  ).trim();
  const reset = { ...buyer, action: "reset", password: "Changed.123", code };
  await b.post(reset);
  assert.equal(await b.state(), null);
  await b.post(reset, 400);
  await b.post({ ...buyer, password: reset.password });
  assert.equal((await b.state()).bookings.length, 4);
  console.log(
    "Hour conflicts, lifecycle, logout, login and one-time reset passed",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    await stop();
  });
