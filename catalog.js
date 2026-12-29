// seed
{
  const view = pages.seed;

  view.packages = view.photo = view.money = view.states = view.cities = void 0;
  view.date = date;
  view.diversifySamples = diversifySamples;
  view.seed = seed;
  view.cities =
    "Pune Mumbai Bengaluru Delhi Hyderabad Ahmedabad Surat Nashik Chennai Jaipur".split(
      " ",
    );
  view.states = [
    "Pending",
    "Accepted",
    "In Progress",
    "Completed",
    "Rejected",
    "Cancelled",
  ];
  const money = (n) => "₹" + Number(n).toLocaleString("en-IN");
  view.money = money;
  function date(offset = 0) {
    let d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  }
  const photo = (i) => (i < 10 ? "/c" + i + ".webp" : "/" + i + ".jpg");
  view.photo = photo;
  const packages = (price) =>
    ["Basic", "Standard", "Premium"].map((name, i) => ({
      name,
      price: +price + [0, 4000, 9500][i],
      reels: [1, 3, 6][i],
      days: 3 + 2 * i,
      revisions: i + 1,
      details: [
        "15–30 seconds • Edited reel",
        "Professional shooting",
        "Concept development & professional editing",
      ][i],
      active: true,
    }));
  view.packages = packages;
  // Only replace original bundled category reels. Uploaded work keeps its source.
  function diversifySamples(creators) {
    const names = [
      "Coffee ritual",
      "A weekend away",
      "Street style",
      "Training session",
      "Salon details",
      "Inside the home",
      "Product close-up",
      "Wedding day",
      "On the road",
      "Inside the studio",
      "Pizza night",
      "Into the wild",
      "Shopping day",
      "Gym tour",
      "Portrait study",
      "First impressions",
      "Watch details",
      "The celebration",
      "City drive",
      "Team stories",
    ];
    for (const c of creators) {
      if (c.id < 10 || c.id >= 24 || c.registered) continue;
      for (const it of c.items) {
        if (it.video !== "/r" + it.cat + ".mp4") continue;
        const primary = it.cat === c.cats[0];
        if (!primary && (c.id >= 20 || it.cat < 4)) continue;
        const index = (primary && c.id < 20 ? 10 : 20) + it.cat;
        it.poster = view.photo(index);
        it.video = "/study-" + index + ".mp4";
        it.title = names[index - 10] + " · Photo reel";
      }
    }
    return creators;
  }
  function seed() {
    let cats =
      "Food & Restaurants|Travel & Hospitality|Fashion & Lifestyle|Fitness & Sports|Beauty & Salons|Real Estate|Product Advertising|Events & Weddings|Automotive|Corporate & Startups"
        .split("|")
        .map((name, id) => ({ name, id, active: true, image: view.photo(id) }));
    let creators =
      "Aarav Mehta,Riya Sharma,Kabir Patel,Ananya Deshmukh,Aditya Joshi,Ishita Kapoor,Arjun Malhotra,Sneha Kulkarni,Dev Shah,Mira Nair,Rohan Das,Nisha Rao,Om Jain,Priya Sethi,Yash Roy,Zoya Khan,Kunal Singh,Aditi Bose,Rahul Iyer,Rhea Sen,Jay Gupta,Alia Kapoor,Vikram Bhat,Tara Gill"
        .split(",")
        .map((name, i) => {
          let k = [0, 2, 3, 1, 8, 4, 5, 7, 6, 9][i % 10],
            second = (k + 5) % 10,
            city = view.cities[(i + Math.floor(i / 10) * 3) % 10],
            cover = view.photo(k + Math.floor(i / 10) * 10);
          let items = [k, second].map((cat, j) => ({
            cat,
            title: cats[cat].name,
            poster: j ? view.photo(second) : cover,
            video: "/r" + cat + ".mp4",
          }));
          const extra = {
            0: [2620043, "At the stove"],
            1: [2795406, "Winter light"],
            3: [3018669, "Road through the canyon"],
            12: [3195395, "Strength in motion"],
            11: [3195396, "A greener studio"],
            18: [3129957, "Blue planet"],
            8: [3130284, "Digital launch"],
            10: [3209829, "Virtual studio"],
          }[i];
          if (extra)
            items.unshift({
              cat: k,
              title: String(extra[1]),
              poster: "/" + extra[0] + ".jpg",
              video: "/" + extra[0] + ".mp4",
            });
          if ([2, 9, 19].includes(i))
            items.unshift({
              cat: k,
              title: ["Training day", "Immersive tech", "Studio session"][
                [2, 9, 19].indexOf(i)
              ],
              video:
                "/" +
                [3195651, 3209828, 3255275][[2, 9, 19].indexOf(i)] +
                ".mp4",
              poster: cover,
            });
          return {
            id: i,
            name,
            slug: name.toLowerCase().replace(" ", "-"),
            city,
            photo: "/a" + i + ".webp",
            cover,
            cats: [k, second],
            items,
            verified: i % 5 !== 4,
            available: i % 8 !== 7,
            blocked: [],
            experience: 2 + ((i * 3) % 9),
            languages:
              "English, Hindi, " +
              ["Marathi", "Gujarati", "Kannada", "Tamil"][i % 4],
            equipment:
              ["Sony FX3", "Canon R6", "iPhone Pro"][i % 3] + " • DJI gimbal",
            skills: "Colour grading, sound design, captions",
            bio:
              "I’m " +
              name.split(" ")[0] +
              ", a " +
              city +
              " filmmaker. I use " +
              [
                "natural light and texture",
                "fast cuts and bold colours",
                "handheld movement",
                "slow cinematic reveals",
              ][i % 4] +
              " to tell stories for " +
              cats[k].name.toLowerCase() +
              " clients.",
            packages: view.packages(
              [2500, 4500, 3500, 6500, 1500, 8500, 12000, 25000][i % 8],
            ),
            status: i === 23 ? "Pending" : "Approved",
            rating: Math.round(49 - (i % 6)) / 10,
            reviews: [
              "Captured the mood beautifully.",
              "Sharp editing and delivered on time.",
            ].map((text, j) => ({
              text,
              name: ["Meera", "Karan", "Neha"][(i + j) % 3],
              rating: 5,
            })),
          };
        });
    let customers =
      "Studio Bloom,Chai House,Olive Gym,Sunrise Hotels,Urban Nest,Fresh Table,Go Motors,Silk Studio,Frame Lab,Indigo Homes,Studio West,Mango Cafe"
        .split(",")
        .map((business, id) => ({
          business,
          id,
          name: ["Aditi", "Ravi", "Anita", "Samir"][id % 4],
          email: "demo" + id + "@example.test",
          status: "Active",
        }));
    let bookings = Array.from({ length: 20 }, (_, i) => {
      let c = creators[i % 3 ? i : 0],
        b = customers[i % 2 ? i % 12 : 0],
        status = view.states[i % 5];
      return {
        id: "RC-" + (1020 - i),
        cid: c.id,
        bid: b.id,
        name: b.name,
        business: b.business,
        title: b.business + " campaign",
        date: date(i % 5 === 3 ? -i : i + 1),
        location: c.city,
        time: "14:00",
        package: "Basic",
        price: c.packages[0].price,
        status,
        history: [status],
      };
    });
    return {
      cats,
      creators: diversifySamples(creators),
      customers,
      bookings,
      cid: 0,
      bid: 0,
      saved: [1, 3],
      compare: [],
      recent: [],
      role: "",
      notices: bookings.slice(0, 12).map((b) => b.title + " · " + b.status),
    };
  }
}

// booking
{
  const view = pages.booking;

  view.quote = quote;
  view.delivery = delivery;
  view.shootTimePassed = shootTimePassed;
  view.startMinutes = startMinutes;
  view.finish = finish;
  view.shootRange = shootRange;
  view.hoursUsed = hoursUsed;
  view.overlaps = overlaps;
  function quote(p) {
    return p
      ? {
          name: p.name,
          price: Number(p.price),
          reels: Number(p.reels),
          days: Number(p.days),
          revisions: Number(p.revisions),
          details: p.details,
        }
      : null;
  }
  function delivery(day, days) {
    if (!day || !days) return "";
    const start = new Date(day + "T00:00:00Z");
    if (Number.isNaN(+start)) return "";
    start.setUTCDate(start.getUTCDate() + Number(days));
    return start.toISOString().slice(0, 10);
  }
  function shootTimePassed(day, time, now = new Date()) {
    const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
    const clock = now
      .toLocaleTimeString("en-GB", { hour12: false, timeZone: "Asia/Kolkata" })
      .slice(0, 5);
    return day < today || (day === today && time <= clock);
  }
  function startMinutes(time) {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
  }
  function finish(time, duration = 1) {
    const end = startMinutes(time) + duration * 60;
    return end > 1440
      ? ""
      : String(Math.floor(end / 60)).padStart(2, "0") +
          ":" +
          String(end % 60).padStart(2, "0");
  }
  function shootRange(b) {
    return b.time + "–" + (finish(b.time, b.duration) || "next day");
  }
  function hoursUsed(time, duration = 1) {
    const start = startMinutes(time);
    return Array.from(
      { length: duration + Number(start % 60 !== 0) },
      (_, i) => "T" + String(Math.floor(start / 60) + i).padStart(2, "0"),
    );
  }
  function overlaps(time, duration, other, length = 1) {
    const gap = startMinutes(other) - startMinutes(time);
    return gap < duration * 60 && gap > -length * 60;
  }
}

// project
{
  const view = pages.project;

  view.activityNames = void 0;
  view.actionsFor = actionsFor;
  view.projectUpdate = projectUpdate;
  const bookingViews = pages.booking;
  view.activityNames = {
    message: "Message",
    deliver: "Reel delivered",
    revise: "Revision requested",
    approve: "Delivery approved",
    propose: "Custom quote",
    agree: "Quote accepted",
    decline: "Quote declined",
  };
  function actionsFor(b, role) {
    if (
      (role !== "business" && role !== "creator") ||
      ["Cancelled", "Rejected"].includes(b.status)
    )
      return [];
    const choices = ["message"];
    if (b.status === "Pending" && b.package === "Custom" && !b.quote) {
      if (role === "creator" && !b.proposal) choices.push("propose");
      if (role === "business" && b.proposal) choices.push("agree", "decline");
    }
    if (b.status === "In Progress") {
      if (role === "creator" && !b.awaitingReview) choices.push("deliver");
      if (role === "business" && b.awaitingReview) {
        choices.push("approve");
        if ((b.revisionsUsed || 0) < (b.quote?.revisions ?? 0))
          choices.push("revise");
      }
    }
    return choices;
  }
  // Apply the same rules to in-browser demos and SQLite transactions.
  function projectUpdate(b, role, x, file) {
    const entries = b.thread || [];
    if (!actionsFor(b, role).includes(x.kind))
      return "This action is unavailable.";
    if (
      entries.length !== x.version ||
      (b.scheduleVersion || 0) !== x.scheduleVersion ||
      b.status !== x.from
    )
      return "Booking changed. Refresh before continuing.";
    if (entries.length >= 500) return "Conversation limit reached.";
    const note = typeof x.note === "string" ? x.note.trim() : "";
    if (
      note.length > 2000 ||
      (!note && ["message", "revise", "propose"].includes(x.kind))
    )
      return "Enter a note of up to 2,000 characters.";
    const entry = {
      kind: x.kind,
      role,
      note,
      created: new Date().toISOString(),
    };
    if (x.kind === "deliver") {
      if (file) entry.file = file;
      else {
        if (typeof x.url !== "string" || x.url.length > 2048)
          return "Enter an HTTPS link.";
        try {
          const link = new URL(x.url);
          if (link.protocol !== "https:" || link.username || link.password)
            return "Use an HTTPS link without credentials.";
          entry.url = link.href;
        } catch {
          return "Enter a valid HTTPS link.";
        }
      }
      b.awaitingReview = true;
    }
    if (x.kind === "revise") {
      b.revisionsUsed = (b.revisionsUsed || 0) + 1;
      b.awaitingReview = false;
    }
    if (x.kind === "approve") {
      b.awaitingReview = false;
      b.status = "Completed";
      b.history.push(b.status);
    }
    if (x.kind === "propose") {
      const price = Number(x.price),
        days = Number(x.days),
        revisions = Number(x.revisions);
      if (
        ![price, days, revisions].every(Number.isInteger) ||
        price < 1 ||
        price > 100000000 ||
        days < 1 ||
        days > 365 ||
        revisions < 0 ||
        revisions > 50
      )
        return "Check the price, days and revisions.";
      entry.offer = {
        name: "Custom",
        details: note,
        price,
        days,
        revisions,
        reels: b.reels,
      };
      b.proposal = entry.offer;
    }
    if (x.kind === "agree") {
      b.quote = b.proposal;
      b.price = b.quote.price;
      b.delivery = bookingViews.delivery(b.date, b.quote.days);
      delete b.proposal;
    }
    if (x.kind === "decline") delete b.proposal;
    b.thread = [...entries, entry];
    return "";
  }
}

// session
{
  const view = pages.session;

  view.allowed = void 0;
  view.switchLists = switchLists;
  view.hydrate = hydrate;
  view.record = record;
  view.audience = audience;
  view.track = track;
  view.passwordCheck = passwordCheck;

  const dataViews = pages.data;
  function switchLists(d, owner) {
    d.lists ??= {};
    if (d.owner !== undefined)
      d.lists[d.owner] = {
        saved: d.saved,
        recent: d.recent,
        compare: d.compare,
      };
    else
      d.lists[d.bid] = { saved: d.saved, recent: d.recent, compare: d.compare };
    d.owner = owner;
    Object.assign(d, d.lists[owner] || { saved: [], recent: [], compare: [] });
  }
  function hydrate(d) {
    dataViews.diversifySamples(d.creators);
    d.events ??= d.bookings.map((b) => ({
      text: b.title + " · " + b.status,
      bid: b.bid,
      cid: b.cid,
      day: dataViews.date(),
    }));
    d.tickets ??= [];
    d.settings ??= {};
    d.views ??= [];
    d.role = sessionStorage.role ?? d.role;
    if (sessionStorage.bid && d.customers[+sessionStorage.bid])
      d.bid = +sessionStorage.bid;
    if (sessionStorage.cid && d.creators[+sessionStorage.cid])
      d.cid = +sessionStorage.cid;
    if (!d.role && d.customers[d.bid]?.registered) d.bid = 0;
    switchLists(d, d.bid);
    return d;
  }
  function record(d, text, subjects = {}) {
    d.events.unshift({
      eventId: crypto.randomUUID(),
      bookingId:
        subjects.bid != null && subjects.cid != null ? subjects.id : undefined,
      kind: subjects.activity,
      text,
      cid: subjects.cid,
      bid: subjects.bid,
      day: dataViews.date(),
      time: new Date().toLocaleTimeString("en-IN"),
      actor: d.role || "Guest",
    });
    d.events.length = Math.min(d.events.length, 500);
  }
  function audience(d) {
    return d.role === "creator"
      ? "creator-" + d.cid
      : d.role === "business"
        ? "business-" + d.bid
        : "admin";
  }
  function track(d, c, item) {
    d.views ??= [];
    d.views.push({
      cid: c.id,
      day: dataViews.date(),
      media: item?.video || "",
    });
    if (d.views.length > 5000) d.views.shift();
  }
  const allowed = (a) => a && !["Rejected", "Suspended"].includes(a.status);
  view.allowed = allowed;
  async function passwordCheck(key, password, create = false) {
    const saved = create ? null : await get("demo:" + key);
    if (!create && !saved) return false;
    const salt = saved?.salt ?? crypto.getRandomValues(new Uint8Array(16));
    const material = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.deriveBits(
          { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
          material,
          256,
        ),
      ),
    ).join(",");
    if (create) await set("demo:" + key, { salt, hash });
    return create || saved.hash === hash;
  }
}
Object.assign(pages.data, pages.seed, { useDB });
