// Analytics
{
  const view = pages.Analytics;

  view.default = Analytics;
  const sessionViews = pages.session;
  const dataViews = pages.data;
  function Analytics({ bookings, admin }) {
    let { d } = dataViews.useDB(),
      [metric, set] = localState(
        admin ? "Users" : d.role === "business" ? "Spending" : "Profile views",
      );
    const business = d.role === "business",
      days = d.settings[sessionViews.audience(d)]?.days || 7;
    let data =
      metric === "Categories"
        ? d.cats.map((t) => ({
            label: t.name,
            value: admin
              ? d.creators.filter((c) => c.cats.includes(t.id)).length
              : d.creators[d.cid].items.filter((i) => i.cat === t.id).length,
          }))
        : Array.from({ length: days }, (_, i) => {
            let date = new Date();
            date.setDate(
              date.getDate() + i - (metric === "Bookings" ? 0 : days - 1),
            );
            const day = date.toLocaleDateString("sv-SE");
            let bs = bookings.filter(
              (b) => b.date === date.toLocaleDateString("sv-SE"),
            );
            return {
              label: date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
              }),
              value:
                metric === "Bookings"
                  ? bs.length
                  : ["Earnings", "Spending"].includes(metric)
                    ? bs
                        .filter((b) => b.status === "Completed")
                        .reduce((v, b) => v + +b.price, 0)
                    : metric === "Users"
                      ? [...d.creators, ...d.customers].filter(
                          (a) => !a.joined || a.joined <= day,
                        ).length
                      : d.views.filter(
                          (v) =>
                            v.cid === d.cid &&
                            v.day === day &&
                            !!v.media === (metric === "Portfolio views"),
                        ).length,
            };
          });
    return el(
      "div",
      { className: "panel stack" },
      el(
        "small",
        null,
        metric === "Bookings"
          ? "Upcoming requests by shoot date"
          : metric === "Categories"
            ? "Current category distribution"
            : metric === "Users"
              ? "Registered accounts including sample users"
              : metric.endsWith("views")
                ? "Profile or reel opens on this browser"
                : "Completed projects by shoot date · ₹",
      ),
      el(
        "select",
        {
          "aria-label": "Metric",
          value: metric,
          onChange: (e) => set(e.target.value),
        },
        [
          ...(admin
            ? ["Users"]
            : business
              ? ["Spending"]
              : ["Profile views", "Portfolio views", "Earnings"]),
          "Bookings",
          ...(business ? [] : ["Categories"]),
        ].map((s) => el("option", { key: s }, s)),
      ),
      el(
        "div",
        {
          style: {
            height: 240,
            minWidth: 0,
            contain: "inline-size",
            overflow: "clip",
          },
        },
        el(
          "div",
          { className: "chartBars" },
          data.map((v, i) =>
            el(
              "span",
              {
                key: i,
                title: v.label + " · " + v.value,
                style: {
                  height:
                    Math.max(
                      1,
                      (v.value * 98) / Math.max(1, ...data.map((p) => p.value)),
                    ) + "%",
                },
              },
              el("small", null, v.value),
              i % Math.ceil(data.length / 5) === 0 && el("em", null, v.label),
            ),
          ),
        ),
      ),
    );
  }
}

// Checkout
{
  const view = pages.Checkout;

  view.default = Checkout;
  const bookingViews = pages.booking;
  const dataViews = pages.data;
  const sessionViews = pages.session;
  function Checkout({ b, role }) {
    const { d, save } = dataViews.useDB();
    const [review, setReview] = localState(false),
      [busy, setBusy] = localState(false),
      [error, warn] = localState("");
    const paper = reference(null);
    const receipt = b.demoReceipt;
    if (!receipt && (role !== "business" || b.status !== "Completed"))
      return null;
    const creator = d.creators[b.cid].name;
    async function confirm() {
      if (busy || receipt) return;
      warn("");
      {
        b.demoReceipt = {
          id: "DEMO-" + crypto.randomUUID(),
          created: new Date().toISOString(),
          amount: Number(b.price),
          creator,
        };
        sessionViews.record(d, "Demo checkout completed", b);
        if (!save("Demo receipt created")) {
          delete b.demoReceipt;
          d.events.shift();
          warn("Could not save. Free browser storage and try again.");
        }
      }
    }
    function print() {
      const win = window.open("", "_blank");
      if (!win) return warn("Allow pop-ups to print this receipt.");
      win.opener = null;
      win.document.title = "Creater Sampark demo receipt";
      win.document.body.style.cssText =
        "font:16px/1.6 system-ui;color:#102a43;padding:32px;overflow-wrap:anywhere";
      win.document.body.appendChild(paper.current.cloneNode(true));
      win.focus();
      win.print();
    }
    return el(
      "section",
      { className: "demoCheckout stack" },
      el(
        "div",
        { ref: paper, className: "stack" },
        el("small", null, "Creater Sampark \u00B7 Simulation only"),
        el("h3", null, receipt ? "Demo receipt" : "Demo checkout"),
        receipt &&
          el(
            fragment,
            null,
            el("p", null, receipt.id),
            el(
              "p",
              null,
              new Date(receipt.created).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              }),
              " ",
              "IST",
            ),
          ),
        (receipt || review) &&
          el(
            fragment,
            null,
            el("p", null, "Booking ", b.id),
            el("p", null, b.title, " \u00B7 ", b.package),
            el("p", null, "Business: ", b.business || b.name),
            el("p", null, "Creator: ", receipt?.creator || creator),
            el(
              "p",
              null,
              "Shoot: ",
              b.date,
              " at ",
              bookingViews.shootRange(b),
              " IST",
            ),
          ),
        el(
          "strong",
          null,
          "Demo total: ",
          dataViews.money(receipt?.amount ?? b.price),
        ),
        el(
          "p",
          null,
          "No money changes hands. This is not a tax invoice or proof of payment.",
        ),
      ),
      receipt
        ? el(
            "button",
            { className: "btn white", onClick: print },
            "Print or save as PDF",
          )
        : review
          ? el(
              fragment,
              null,
              el(
                "button",
                { className: "btn", disabled: busy, onClick: confirm },
                "Confirm demo checkout",
              ),
              el(
                "button",
                { disabled: busy, onClick: () => setReview(false) },
                "Back to booking",
              ),
            )
          : el(
              "button",
              { className: "btn white", onClick: () => setReview(true) },
              "Review demo checkout",
            ),
      error && el("p", { role: "alert" }, error),
    );
  }
}

// Dashboard
{
  const view = pages.Dashboard;

  view.default = Dashboard;
  const CheckoutViews = pages.Checkout;
  const ProjectPanelViews = pages.ProjectPanel;
  const ToolsViews = pages.Tools;
  const sessionViews = pages.session;
  const dataViews = pages.data;
  const FormsViews = pages.Forms;
  const SiteViews = pages.Site;
  const bookingViews = pages.booking;
  const MarketViews = pages.Market;
  const AnalyticsViews = pages.Analytics;
  let routes = {
    creator:
      "dashboard profile portfolio pricing bookings calendar analytics settings",
    business:
      "dashboard analytics discover bookings favourites compare profile settings",
    admin: "dashboard creators customers bookings categories reports settings",
  };
  function recommended(creators, d, business) {
    const interests = new Set(
      [...d.saved, ...d.recent].flatMap((id) => d.creators[id]?.cats || []),
    );
    const city = business.location?.trim().toLowerCase();
    const score = (c) =>
      (city && c.city.toLowerCase() === city ? 5 : 0) +
      c.cats.filter((id) => interests.has(id)).length * 2 +
      Number(c.available) +
      Number(!!c.registered) * 3;
    return [...creators].sort((a, b) => score(b) - score(a)).slice(0, 3);
  }
  function Dashboard({ role, page }) {
    let { d, save, creators } = dataViews.useDB(),
      [open, toggle] = localState(false),
      [filter, setFilter] = localState("All"),
      [paused, setPaused] = localState(false),
      [bell, show] = localState(false),
      [id, select] = localState(new URLSearchParams(route().search).get("id")),
      admin = role === "admin",
      creator = role === "creator",
      business = role === "business",
      c = d.creators[d.cid],
      b = d.customers[d.bid],
      account = creator ? c : b,
      bookings = d.bookings.filter(
        (x) => admin || (creator ? x.cid === c.id : x.bid === b.id),
      ),
      links = routes[role].split(" "),
      picked = bookings.find((b) => b.id === id);
    const key = sessionViews.audience(d),
      prefs = d.settings[key] || {},
      events = d.events.filter(
        (e) => admin || (creator ? e.cid === c.id : e.bid === b.id),
      ),
      seen = new Set(prefs.seen || []),
      isNew = (e) =>
        e.actor !== role &&
        (e.eventId
          ? !seen.has(e.eventId)
          : events.length - events.indexOf(e) > (prefs.read || 0)),
      unread = events.filter(isNew).length,
      visible = events.filter(
        (e) =>
          filter === "All" ||
          (filter === "Unread" ? isNew(e) : e.kind === "message"),
      ),
      identity = actor(d);
    function mark(item) {
      d.settings[key] = {
        ...prefs,
        read: item ? prefs.read : events.length,
        seen: events
          .filter(
            (e) => e.eventId && (!item || e === item || seen.has(e.eventId)),
          )
          .map((e) => e.eventId),
      };
      save();
    }
    if (!links.includes(page)) return el(SiteViews.Missing, null);
    let pending = bookings.filter((b) => b.status === "Pending").length,
      done = bookings.filter((b) => b.status === "Completed"),
      active = bookings.filter((b) =>
        ["Accepted", "In Progress"].includes(b.status),
      ),
      value = (admin ? bookings : done).reduce(
        (v, b) => v + Number(b.price),
        0,
      );
    let stats = {
      Bookings: bookings.length,
      Completed: done.length,
      ...(admin
        ? {
            Creators: d.creators.length,
            Customers: d.customers.length,
            Approvals: d.creators.filter((c) => c.status === "Pending").length,
          }
        : creator
          ? {
              "Profile views": d.views.filter((v) => v.cid === c.id && !v.media)
                .length,
              Pending: pending,
              Rating: Number(c.rating).toFixed(1),
            }
          : { Pending: pending, Active: active.length, Saved: d.saved.length }),
      [admin ? "Booking value" : creator ? "Est. earnings" : "Est. spending"]:
        dataViews.money(value),
    };
    async function logout() {
      d.role = "";
      d.remember = false;
      d.bid = 0;
      d.cid = 0;
      save();
      navigate("/login");
    }
    return el(
      "div",
      { className: prefs.compact ? "dash compact" : "dash" },
      el(
        "aside",
        { className: open ? "open" : "" },
        el("small", { className: "workspaceTitle" }, role, " workspace"),
        links.map((l) =>
          el(
            Link,
            {
              className: l === page ? "selected" : "",
              key: l,
              href: l === "compare" ? "/compare" : "/" + role + "/" + l,
            },
            {
              dashboard: "Overview",
              pricing: "Pricing packages",
              favourites: "Saved creators",
              reports: "Reviews & reports",
              bookings: creator ? "Booking requests" : "Bookings",
            }[l] || l,
          ),
        ),
        el("button", { onClick: logout }, "Logout"),
      ),
      el(
        "main",
        { className: "stack" },
        el(
          "div",
          { className: "row wrapline topbar" },
          el(
            "button",
            {
              className: "mobile",
              "aria-expanded": open,
              "aria-label": open ? "Close sidebar" : "Menu",
              onClick: () => toggle(!open),
            },
            open ? "Close" : "Menu",
          ),
          el("b", { className: "capitalize" }, role, " \u00B7 ", "Demo"),
          el(
            "button",
            {
              className: "ml-auto",
              onClick: () => {
                setFilter("All");
                show(true);
              },
            },
            "Alerts",
            !prefs.mute &&
              unread > 0 &&
              el("sup", null, " ", unread, " unread"),
          ),
          !admin &&
            el(
              "select",
              {
                "aria-label": "Demo account",
                className: "account",
                value: account.id,
                onChange: (e) => {
                  d[creator ? "cid" : "bid"] = +e.target.value;
                  save();
                  select(null);
                },
              },
              (creator ? d.creators : d.customers)
                .filter(
                  (a) =>
                    a.id === account.id ||
                    (!a.registered && sessionViews.allowed(a)),
                )
                .map((a) =>
                  el(
                    "option",
                    { key: a.id, value: a.id },
                    creator ? a.name : a.business,
                  ),
                ),
            ),
          el(Link, { href: "/login" }, "Switch role"),
        ),
        bell &&
          el(
            SiteViews.Modal,
            { close: () => show(false) },
            el("h3", null, "Notifications"),
            el(
              "div",
              { className: "row wrapline alertFilters" },
              ["All", "Unread", "Messages"].map((label) =>
                el(
                  "button",
                  {
                    key: label,
                    "aria-pressed": filter === label,
                    onClick: () => setFilter(label),
                  },
                  label,
                ),
              ),
              !!unread &&
                el("button", { onClick: () => mark() }, "Mark all as read"),
            ),
            paused &&
              el(
                "small",
                { role: "status" },
                "Alerts paused. Retrying automatically.",
              ),
            !visible.length &&
              el(
                "p",
                null,
                "No",
                " ",
                filter === "Messages"
                  ? "messages"
                  : filter === "Unread"
                    ? "unread alerts"
                    : "activity",
                " ",
                "yet.",
              ),
            visible.map((n, i) =>
              el(
                "article",
                {
                  className: "alertItem",
                  "data-new": isNew(n),
                  key: n.eventId || i,
                },
                el(
                  "small",
                  null,
                  isNew(n) && "Unread · ",
                  n.actor,
                  " \u00B7 ",
                  n.day,
                  " ",
                  n.time,
                ),
                el("strong", null, n.text),
                el(
                  "div",
                  { className: "row wrapline" },
                  n.bookingId &&
                    el(
                      "button",
                      {
                        onClick: () => {
                          if (isNew(n)) mark(n);
                          show(false);
                          if (!bookings.some((b) => b.id === n.bookingId)) {
                            navigate(
                              "/" +
                                role +
                                "/bookings?id=" +
                                encodeURIComponent(n.bookingId),
                            );
                            return;
                          }
                          select(n.bookingId);
                          if (n.kind === "message")
                            requestAnimationFrame(() =>
                              document
                                .querySelector(".project")
                                ?.scrollIntoView({ block: "start" }),
                            );
                        },
                      },
                      n.kind === "message"
                        ? "Open conversation"
                        : "View booking",
                    ),
                  isNew(n) &&
                    n.eventId &&
                    el("button", { onClick: () => mark(n) }, "Mark as read"),
                ),
              ),
            ),
          ),
        el(
          "h1",
          { className: "capitalize" },
          page === "dashboard" ? "Overview" : page,
        ),
        !admin && el("small", null, account.status, " \u00B7 ", account.name),
        page === "dashboard"
          ? el(
              fragment,
              null,
              el(
                "div",
                { className: "metrics" },
                Object.entries(stats).map(([label, n]) =>
                  el(
                    "div",
                    { className: "panel", key: label },
                    el("small", null, label),
                    el(ToolsViews.Counter, { value: n }),
                  ),
                ),
              ),
              el(AnalyticsViews.default, {
                key: key,
                bookings: bookings,
                admin: admin,
              }),
              el("h3", null, "Recent requests"),
              el(Requests, { list: bookings.slice(0, 5), select: select }),
              admin
                ? el(
                    fragment,
                    null,
                    el("h3", null, "Pending approvals"),
                    d.creators
                      .filter((a) => a.status === "Pending")
                      .map((a) =>
                        el(
                          Link,
                          { key: a.id, href: "/admin/creators" },
                          a.name,
                          " \u00B7 Review application",
                        ),
                      ),
                    el("h3", null, "Recent registrations"),
                    d.creators
                      .slice(-3)
                      .reverse()
                      .map((a) =>
                        el(
                          Link,
                          { key: a.id, href: "/admin/creators" },
                          a.name,
                          " \u00B7 ",
                          a.status,
                        ),
                      ),
                  )
                : el(
                    fragment,
                    null,
                    el("h3", null, "Upcoming shoots"),
                    el(Requests, {
                      list: active.filter((b) => b.date >= dataViews.date()),
                      select: select,
                    }),
                    creator
                      ? el(
                          "div",
                          { className: "panel" },
                          "Profile completion \u00B7",
                          " ",
                          [
                            c.photo,
                            c.bio,
                            c.items.length,
                            c.skills,
                            c.packages.length,
                          ].filter(Boolean).length * 20,
                          "%",
                          c.items.map((it, i) =>
                            el(
                              "p",
                              { key: i },
                              it.title,
                              " \u00B7",
                              " ",
                              d.views.filter(
                                (v) => v.cid === c.id && v.media === it.video,
                              ).length,
                              " ",
                              "reel opens",
                            ),
                          ),
                        )
                      : el(
                          fragment,
                          null,
                          !!d.recent.length &&
                            el(
                              fragment,
                              null,
                              el("h3", null, "Recently viewed"),
                              el(MarketViews.Grid, {
                                list: d.recent.map((i) => d.creators[i]),
                              }),
                            ),
                          el("h3", null, "Recommended creators"),
                          el(MarketViews.Grid, {
                            list: recommended(creators, d, b),
                          }),
                        ),
                  ),
            )
          : page === "bookings"
            ? el(Requests, { list: bookings, select: select, filter: true })
            : page === "analytics"
              ? el(
                  fragment,
                  null,
                  el(AnalyticsViews.default, {
                    key: key,
                    bookings: bookings,
                    admin: false,
                  }),
                  el(ToolsViews.Ledger, { list: bookings }),
                )
              : page === "calendar"
                ? el(Calendar, {
                    key: key,
                    c: c,
                    bookings: bookings,
                    select: select,
                  })
                : page === "favourites"
                  ? el(MarketViews.Grid, {
                      list: d.saved.map((i) => d.creators[i]),
                    })
                  : page === "discover"
                    ? el(MarketViews.Listing, null)
                    : page === "profile"
                      ? el(Edit, {
                          key: account.id,
                          a: account,
                          creator: creator,
                        })
                      : page === "portfolio" || page === "pricing"
                        ? el(Manage, {
                            key: c.id,
                            c: c,
                            video: page === "portfolio",
                          })
                        : page === "settings"
                          ? el(
                              "div",
                              { className: "panel stack" },
                              el(ToolsViews.Settings, null),
                              el(
                                fragment,
                                null,
                                el(
                                  "p",
                                  null,
                                  "Reset removes all demo profiles, uploads and requests from this browser and restores sample records.",
                                ),
                                el(
                                  "button",
                                  {
                                    className: "btn",
                                    onClick: async () => {
                                      if (confirm("Reset all demo changes?")) {
                                        await clear().catch(() => {});
                                        localStorage.removeItem("rc");
                                        for (const k of Object.keys(
                                          sessionStorage,
                                        ))
                                          if (k.startsWith("cs-shoot:demo:"))
                                            sessionStorage.removeItem(k);
                                        for (let k of ["role", "bid", "cid"])
                                          sessionStorage.removeItem(k);
                                        navigate("/");
                                      }
                                    },
                                  },
                                  "Reset demo data",
                                ),
                              ),
                              el("button", { onClick: logout }, "Log out"),
                            )
                          : el(
                              fragment,
                              null,
                              page === "reports" &&
                                el(
                                  "section",
                                  { className: "panel stack" },
                                  el("h3", null, "Contact messages"),
                                  !d.messages?.length &&
                                    el("p", null, "No messages yet."),
                                  d.messages?.map((m) =>
                                    el(
                                      "article",
                                      { key: m.id },
                                      el("b", null, m.name),
                                      " \u00B7 ",
                                      m.email,
                                      " \u00B7 ",
                                      m.created,
                                      el("p", null, m.message),
                                    ),
                                  ),
                                ),
                              el(Admin, { page: page, select: select }),
                            ),
        picked &&
          el(
            SiteViews.Modal,
            { close: () => select(null) },
            el(Request, { key: picked.id, b: picked, role: role }),
          ),
      ),
    );
  }
  function Requests({ list, select, filter = false }) {
    let [status, set] = localState(""),
      results = list.filter((b) => !status || b.status === status);
    return el(
      "div",
      { className: "panel" },
      filter &&
        el(
          "select",
          {
            "aria-label": "Status",
            value: status,
            onChange: (e) => set(e.target.value),
          },
          el("option", { value: "" }, "All statuses"),
          dataViews.states.map((s) => el("option", { key: s }, s)),
        ),
      results.length
        ? results.map((b) =>
            el(
              "button",
              { className: "request", key: b.id, onClick: () => select(b.id) },
              el(
                "div",
                null,
                el("b", null, b.title),
                el(
                  "small",
                  null,
                  b.business,
                  " \u00B7 ",
                  b.name,
                  " \u00B7 ",
                  b.date,
                  " ",
                  bookingViews.shootRange(b),
                  " IST \u00B7",
                  " ",
                  b.location,
                ),
              ),
              el(
                "div",
                null,
                b.package,
                " \u00B7 ",
                dataViews.money(b.price),
                el("small", null, b.status),
              ),
            ),
          )
        : "No matching requests",
    );
  }
  function Request({ b, role }) {
    let { d, save } = dataViews.useDB(),
      c = d.creators[b.cid],
      business = role === "business",
      [error, warn] = localState(""),
      [saving, setSaving] = localState(false);
    async function reschedule(e) {
      e.preventDefault();
      if (saving) return;
      const form = e.currentTarget,
        fields = new FormData(form);
      const day = String(fields.get("date")),
        time = String(fields.get("time"));
      if (
        (day === b.date && time === b.time) ||
        bookingViews.shootTimePassed(day, time)
      )
        return warn("Choose a different future time in India.");
      if (!MarketViews.ready(c, day, d, time, b.id, b.duration))
        return warn("This hour is unavailable.");
      const change = {
        action: "reschedule",
        actor: actor(d),
        id: b.id,
        from: b.status,
        previousDate: b.date,
        previousTime: b.time,
        date: day,
        time,
      };
      b.history.push(
        "Rescheduled from " + b.date + " " + b.time + " IST",
        "Pending",
      );
      Object.assign(b, {
        date: day,
        time,
        delivery: bookingViews.delivery(day, b.quote?.days),
        status: "Pending",
      });
      sessionViews.record(
        d,
        b.title + " rescheduled to " + day + " " + time + " IST · Pending",
        b,
      );
      if (save("New time requested")) {
        warn("");
        form.closest("details").open = false;
      }
    }
    function status(s) {
      if (
        (s === "Accepted" ||
          (s === "In Progress" && b.status !== "Accepted")) &&
        (!MarketViews.ready(c, b.date, d, b.time, b.id, b.duration) ||
          (s === "Accepted" && bookingViews.shootTimePassed(b.date, b.time)))
      )
        return warn("Date unavailable");
      const from = b.status;
      b.status = s;
      b.history.push(s);
      sessionViews.record(d, b.title + " · " + s, b);
      save("Status updated", {
        action: "transition",
        from,
        status: s,
        id: b.id,
        scheduleVersion: b.scheduleVersion,
      });
      warn("");
    }
    return el(
      fragment,
      null,
      el("h3", null, b.title),
      el(Link, { href: "/creators/" + c.slug }, c.name),
      el("b", null, b.history.join(", ")),
      el(
        "p",
        null,
        b.date,
        " at ",
        bookingViews.shootRange(b),
        " IST",
        " ",
        b.delivery && " · Delivery " + b.delivery,
      ),
      business &&
        !d.freeze &&
        ["Pending", "Accepted"].includes(b.status) &&
        el(
          "details",
          null,
          el("summary", null, "Reschedule shoot"),
          el("small", null, "Duration stays at ", b.duration || 1, " hr."),
          el(
            "form",
            { className: "stack", onSubmit: reschedule },
            el(
              "p",
              null,
              b.status === "Accepted"
                ? "Submitting releases your current slot. The creator must accept the new time."
                : "The creator will review the new time.",
            ),
            el(
              "label",
              null,
              "New date",
              el("input", {
                name: "date",
                type: "date",
                required: true,
                min: dataViews.date(),
                defaultValue: b.date,
              }),
            ),
            el(
              "label",
              null,
              "New time (IST)",
              el("input", {
                name: "time",
                type: "time",
                required: true,
                defaultValue: b.time,
              }),
            ),
            el(
              "button",
              { className: "btn", disabled: saving },
              saving ? "Saving…" : "Request new time",
            ),
          ),
        ),
      b.quote &&
        el(
          "div",
          { className: "panel" },
          el(MarketViews.Package, { p: b.quote }),
        ),
      el(
        "div",
        { className: "row wrapline" },
        (role === "admin"
          ? b.demoReceipt
            ? []
            : dataViews.states.filter((s) => s !== b.status)
          : business
            ? ["Pending", "Accepted"].includes(b.status)
              ? ["Cancelled"]
              : []
            : {
                Pending: b.proposal ? ["Rejected"] : ["Accepted", "Rejected"],
                Accepted: ["In Progress"],
                "In Progress": b.thread?.some((e) => e.kind === "deliver")
                  ? []
                  : ["Completed"],
              }[b.status] || []
        ).map((s) =>
          el(
            "button",
            {
              disabled: saving,
              className: "pill",
              key: s,
              onClick: () => status(s),
            },
            {
              Accepted: "Accept",
              Rejected: "Reject",
              Cancelled: "Cancel",
              Completed: "Mark completed",
              "In Progress": "Start project",
            }[s] || s,
          ),
        ),
      ),
      error && el("p", { role: "alert" }, error),
      el(CheckoutViews.default, { b: b, role: role }),
      el(ProjectPanelViews.default, { b: b, role: role }),
      business && el(Link, { href: "/booking/" + c.id }, "Rebook"),
      business &&
        b.status === "Completed" &&
        !b.reviewed &&
        el(
          "form",
          {
            onSubmit: (e) => {
              e.preventDefault();
              let f = new FormData(e.currentTarget);
              c.reviews.unshift({
                name: b.name,
                rating: Number(f.get("rating")),
                text: f.get("text"),
              });
              c.rating =
                c.reviews.reduce((s, r) => s + r.rating, 0) / c.reviews.length;
              b.reviewed = true;
              save("Review posted", {
                action: "review",
                id: b.id,
                text: f.get("text"),
                rating: Number(f.get("rating")),
              });
            },
          },
          el("input", {
            name: "rating",
            "aria-label": "Rating",
            type: "number",
            min: "1",
            max: "5",
            required: true,
            defaultValue: 5,
          }),
          el("textarea", {
            "aria-label": "Review",
            name: "text",
            placeholder: "Write a review",
            required: true,
          }),
          el("button", { className: "btn" }, "Submit review"),
        ),
      role !== "admin" && el(ToolsViews.Issue, { booking: b }),
      el(FormsViews.Summary, { x: b }),
    );
  }
  function Edit({ a, creator }) {
    let { d, save, toast } = dataViews.useDB(),
      [x, set] = localState({ ...a }),
      change = (o) => set({ ...x, ...o });
    return el(
      "form",
      {
        className: "panel stack",
        onSubmit: (e) => {
          e.preventDefault();
          if (creator && !x.cats.length) return toast("Select categories");
          if (
            x.email &&
            x.email !== a.email &&
            [...d.creators, ...d.customers].some(
              (y) =>
                y !== a && y.email?.toLowerCase() === x.email.toLowerCase(),
            )
          )
            return toast("Email already registered");
          Object.assign(a, x);
          save("Profile saved", { action: "profile", profile: a });
        },
      },
      !creator && el("b", null, "Business logo"),
      el(FormsViews.Upload, { field: "photo", x: x, change: change }),
      creator &&
        el(
          fragment,
          null,
          el(FormsViews.Upload, { field: "cover", x: x, change: change }),
          el(FormsViews.Tags, { x: x, change: change }),
          el(
            "label",
            null,
            el("input", {
              type: "checkbox",
              checked: x.available,
              onChange: () => change({ available: !x.available }),
            }),
            " ",
            "Available",
          ),
        ),
      el(FormsViews.Fields, {
        keys: creator
          ? "name city languages experience bio skills equipment locations social"
          : "name business email phone industry address preferences",
        x: x,
        change: change,
      }),
      el("button", { className: "btn" }, "Save profile"),
    );
  }
  function Manage({ c, video }) {
    let { save: persist, cats, toast } = dataViews.useDB(),
      save = (m = "") => persist(m, { action: "profile", profile: c }),
      list = video ? c.items : c.packages,
      [x, set] = localState(null),
      [idx, pick] = localState(0),
      change = (o) => set((prev) => ({ ...prev, ...o }));
    return el(
      fragment,
      null,
      el(
        "button",
        {
          className: "btn",
          onClick: () => {
            set(video ? { cat: cats[0]?.id } : { active: true });
            pick(list.length);
          },
        },
        "Add ",
        video ? "reel" : "package",
      ),
      x &&
        el(
          "form",
          {
            className: "panel stack",
            onSubmit: (e) => {
              e.preventDefault();
              if (video && !x.video) return toast("Upload video first");
              list[idx] = x;
              set(null);
              save("Saved");
            },
          },
          video &&
            el(
              fragment,
              null,
              el(FormsViews.Upload, { field: "video", x: x, change: change }),
              el(FormsViews.Upload, { field: "poster", x: x, change: change }),
              el(
                "select",
                {
                  "aria-label": "Category",
                  value: x.cat,
                  onChange: (e) => change({ cat: +e.target.value }),
                },
                cats.map((t) =>
                  el("option", { key: t.id, value: t.id }, t.name),
                ),
              ),
            ),
          el(FormsViews.Fields, {
            keys: video
              ? "title description"
              : "name price reels days revisions details",
            x: x,
            change: change,
          }),
          el("button", { className: "btn" }, "Save changes"),
          el("button", { type: "button", onClick: () => set(null) }, "Cancel"),
        ),
      list.map((it, i) =>
        el(
          "div",
          { className: "panel row wrapline", key: i },
          video &&
            el(
              "div",
              { className: "mini" },
              el(SiteViews.Clip, { item: it, controls: true }),
            ),
          el(
            "b",
            null,
            video ? it.title : it.name + " · " + dataViews.money(it.price),
          ),
          el(
            "button",
            {
              onClick: () => {
                set({ ...it });
                pick(i);
              },
            },
            "Edit",
          ),
          video
            ? el(
                fragment,
                null,
                i > 0 &&
                  el(
                    "button",
                    {
                      onClick: () => {
                        list.splice(i - 1, 0, ...list.splice(i, 1));
                        set(null);
                        save();
                      },
                    },
                    "Move up",
                  ),
                el(
                  "button",
                  {
                    onClick: () => {
                      list.forEach((v) => (v.featured = false));
                      it.featured = true;
                      list.unshift(...list.splice(i, 1));
                      set(null);
                      save();
                    },
                  },
                  it.featured ? "Featured" : "Feature",
                ),
                el(
                  "button",
                  {
                    onClick: () => {
                      list.splice(i, 1);
                      set(null);
                      save("Deleted");
                    },
                  },
                  "Delete",
                ),
              )
            : el(
                "button",
                {
                  onClick: () => {
                    it.active = !it.active;
                    save();
                  },
                },
                it.active ? "Disable" : "Enable",
              ),
        ),
      ),
    );
  }
  function Calendar({ c, bookings, select }) {
    let { save } = dataViews.useDB(),
      [m, set] = localState(0),
      [slot, hour] = localState(""),
      now = new Date(),
      first = new Date(now.getFullYear(), now.getMonth() + m, 1);
    return el(
      "div",
      { className: "panel stack" },
      el(
        "div",
        { className: "row between" },
        el(
          "button",
          { "aria-label": "Previous month", onClick: () => set(m - 1) },
          "Previous",
        ),
        first.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
        el(
          "button",
          { "aria-label": "Next month", onClick: () => set(m + 1) },
          "Next",
        ),
      ),
      el(
        "label",
        null,
        "Block or reopen",
        el(
          "select",
          { value: slot, onChange: (e) => hour(e.target.value) },
          el("option", { value: "" }, "Full day"),
          Array.from({ length: 24 }, (_, i) =>
            el(
              "option",
              { key: i, value: "T" + String(i).padStart(2, "0") },
              String(i).padStart(2, "0"),
              ":00 \u2013 ",
              String(i).padStart(2, "0"),
              ":59",
            ),
          ),
        ),
      ),
      "Tap a date to toggle availability. Dots open requests.",
      el(
        "div",
        { className: "calendar" },
        "SMTWTFS".split("").map((s, i) => el("b", { key: i }, s)),
        Array.from(
          {
            length: new Date(
              first.getFullYear(),
              first.getMonth() + 1,
              0,
            ).getDate(),
          },
          (_, i) => {
            let day = new Date(
                first.getFullYear(),
                first.getMonth(),
                i + 1,
              ).toLocaleDateString("sv-SE"),
              block = day + slot,
              blocked = c.blocked.includes(block),
              matches = bookings.filter(
                (b) =>
                  b.date === day &&
                  !["Cancelled", "Rejected"].includes(b.status),
              );
            return el(
              "div",
              {
                key: i,
                style: !i ? { gridColumnStart: first.getDay() + 1 } : {},
              },
              el(
                "button",
                {
                  disabled:
                    day < dataViews.date() ||
                    (!!slot && c.blocked.includes(day)) ||
                    matches.some(
                      (b) =>
                        ["Accepted", "In Progress"].includes(b.status) &&
                        (!slot ||
                          bookingViews
                            .hoursUsed(b.time, b.duration)
                            .includes(slot)),
                    ),
                  "aria-pressed": blocked,
                  "aria-label": i + 1 + " · " + block,
                  className: blocked ? "blocked" : "",
                  onClick: () => {
                    c.blocked = blocked
                      ? c.blocked.filter((x) => x !== block)
                      : [...c.blocked, block];
                    save("", { action: "profile", profile: c });
                  },
                },
                i + 1,
              ),
              matches.map((b) =>
                el(
                  "button",
                  {
                    className: "selected",
                    key: b.id,
                    "aria-label": "View " + b.title,
                    onClick: () => select(b.id),
                  },
                  "View",
                ),
              ),
            );
          },
        ),
      ),
    );
  }
  function Admin({ page, select }) {
    let { d, save } = dataViews.useDB(),
      [q, set] = localState(""),
      [status, filter] = localState("");
    if (page === "reports")
      return el(
        fragment,
        null,
        el(ToolsViews.Reports, { select: select }),
        d.creators.map((c) =>
          el(
            "details",
            { key: c.id },
            el(
              "summary",
              null,
              c.name,
              " \u00B7 ",
              c.reviews.length,
              " reviews",
            ),
            c.reviews.map((r, i) =>
              el(
                "p",
                { key: i },
                r.name,
                " \u00B7 ",
                r.rating,
                "/5 ",
                r.text,
                " ",
                el(
                  "button",
                  {
                    onClick: () => {
                      c.reviews.splice(i, 1);
                      c.rating =
                        c.reviews.reduce((s, r) => s + r.rating, 0) /
                        (c.reviews.length || 1);
                      save("", {
                        action: "moderate",
                        id: c.id,
                        kind: "creator",
                        remove: i,
                      });
                    },
                  },
                  "Remove",
                ),
              ),
            ),
          ),
        ),
      );
    let category = page === "categories",
      creator = page === "creators",
      list = category ? d.cats : d[page];
    function rename(a) {
      let name = prompt("Category name", a?.name || "")?.trim();
      if (!name || list.some((i) => i.name === name)) return;
      sessionViews.record(
        d,
        (a ? "Renamed category to " : "Added category ") + name,
      );
      if (a) a.name = name;
      else list.push({ name, id: list.length, image: "/19.jpg", active: true });
      save("", { action: "categories", cats: list });
    }
    return el(
      fragment,
      null,
      el("input", {
        "aria-label": "Search records",
        placeholder: "Search records",
        value: q,
        onChange: (e) => set(e.target.value),
      }),
      category
        ? el(
            "button",
            { className: "btn", onClick: () => rename() },
            "Add category",
          )
        : el(
            "select",
            {
              "aria-label": "Account status",
              onChange: (e) => filter(e.target.value),
            },
            el("option", { value: "" }, "All statuses"),
            Array.from(new Set(list.map((a) => a.status))).map((s) =>
              el("option", { key: s }, s),
            ),
          ),
      list
        .filter(
          (a) =>
            [a.name, a.business, a.email]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()) &&
            (!status || a.status === status),
        )
        .map((a) =>
          el(
            "div",
            { className: "panel stack", key: a.id },
            el("strong", null, a.business || a.name, " \u00B7 ", a.status),
            el(
              "div",
              { className: "row wrapline" },
              category
                ? el(
                    fragment,
                    null,
                    el("button", { onClick: () => rename(a) }, "Edit"),
                    el(
                      "button",
                      {
                        onClick: () => {
                          a.active = !a.active;
                          sessionViews.record(
                            d,
                            a.name + (a.active ? " enabled" : " disabled"),
                          );
                          save("", { action: "categories", cats: list });
                        },
                      },
                      a.active ? "Disable" : "Enable",
                    ),
                  )
                : el(
                    fragment,
                    null,
                    creator &&
                      el(
                        fragment,
                        null,
                        el(
                          Link,
                          { href: "/creators/" + a.slug },
                          "View profile",
                        ),
                        el(
                          "button",
                          {
                            onClick: () => {
                              a.verified = !a.verified;
                              sessionViews.record(
                                d,
                                a.name +
                                  (a.verified ? " verified" : " unverified"),
                                { cid: a.id },
                              );
                              save("", {
                                action: "moderate",
                                kind: "creator",
                                id: a.id,
                                verified: a.verified,
                              });
                            },
                          },
                          a.verified ? "Unverify" : "Verify",
                        ),
                      ),
                    (creator
                      ? ["Approved", "Rejected", "Suspended"]
                      : ["Active", "Suspended"]
                    )
                      .filter((s) => s !== a.status)
                      .map((s) =>
                        el(
                          "button",
                          {
                            key: s,
                            onClick: () => {
                              a.status = s;
                              sessionViews.record(
                                d,
                                a.name + " · " + s,
                                creator ? { cid: a.id } : { bid: a.id },
                              );
                              save("Status updated", {
                                action: "moderate",
                                kind: creator ? "creator" : "business",
                                id: a.id,
                                status: s,
                              });
                            },
                          },
                          s === "Suspended"
                            ? "Suspend"
                            : s === "Rejected"
                              ? "Reject"
                              : a.status === "Suspended" || s === "Active"
                                ? "Reactivate"
                                : "Approve",
                        ),
                      ),
                  ),
            ),
            !category &&
              !creator &&
              el(
                "details",
                null,
                el("summary", null, "Customer details & history"),
                el(FormsViews.Summary, { x: a }),
                el(Requests, {
                  list: d.bookings.filter((b) => b.bid === a.id),
                  select: select,
                }),
              ),
          ),
        ),
    );
  }
}

// ProjectPanel
{
  const view = pages.ProjectPanel;

  view.default = Project;
  const dataViews = pages.data;
  const sessionViews = pages.session;
  const projectViews = pages.project;
  const labels = {
    message: "Send message",
    deliver: "Submit delivery",
    approve: "Approve and complete",
    revise: "Request revision",
    propose: "Send quote",
    agree: "Accept quote",
    decline: "Decline quote",
  };
  function Project({ b, role }) {
    const { d, save, syncBooking } = dataViews.useDB();
    const [busy, setBusy] = localState(false),
      [error, warn] = localState("");
    const actions = projectViews.actionsFor(b, role);
    const url = "/" + role + "/bookings?id=" + encodeURIComponent(b.id);

    const [upload, setUpload] = localState(false);
    async function submit(e, kind) {
      e.preventDefault();
      if (busy) return;
      const form = e.currentTarget;
      const data = {
        ...Object.fromEntries(new FormData(form)),
        action: "project",
        id: b.id,
        actor: actor(d),
        kind,
        version: b.thread?.length || 0,
        from: b.status,
        scheduleVersion: b.scheduleVersion || 0,
      };
      warn("");
      {
        const problem = projectViews.projectUpdate(b, role, data);
        if (problem) return warn(problem);
        sessionViews.record(
          d,
          b.title + " · " + projectViews.activityNames[kind],
          {
            ...b,
            activity: kind,
          },
        );
        if (save(projectViews.activityNames[kind])) form.reset();
      }
    }
    return el(
      "section",
      { className: "project stack" },
      el(
        "div",
        { className: "row between" },
        el("h3", null, "Project updates"),
        el(
          "button",
          { type: "button", onClick: () => navigate(url) },
          "Refresh",
        ),
      ),
      el(
        "small",
        null,
        "Visible to the business, creator and administrator.",
        " ",
        "Refresh to see replies.",
      ),
      !!b.thread?.length &&
        el(
          "div",
          {
            className: "thread",
            tabIndex: 0,
            "aria-label": "Project history",
            role: "region",
          },
          [...b.thread].reverse().map((entry, i) =>
            el(
              "article",
              { key: entry.created + i },
              el("b", null, projectViews.activityNames[entry.kind]),
              el(
                "small",
                null,
                entry.role,
                " \u00B7",
                " ",
                new Date(entry.created).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                }),
                " ",
                "IST",
              ),
              entry.offer &&
                el(
                  "p",
                  null,
                  dataViews.money(entry.offer.price),
                  " \u00B7 ",
                  entry.offer.days,
                  " days \u00B7",
                  " ",
                  entry.offer.revisions,
                  " revisions",
                ),
              el("p", null, entry.note),
              entry.url &&
                el(
                  "a",
                  {
                    href: entry.url,
                    target: "_blank",
                    rel: "noopener noreferrer",
                  },
                  "Open delivery on ",
                  new URL(entry.url).hostname,
                ),
            ),
          ),
        ),
      b.proposal &&
        el(
          "p",
          null,
          "Awaiting quote approval for ",
          dataViews.money(b.proposal.price),
          ". The creator still needs to confirm the shoot.",
        ),
      b.awaitingReview &&
        el(
          "p",
          null,
          "Delivery ready for review. Revisions used: ",
          b.revisionsUsed || 0,
          " of",
          " ",
          b.quote?.revisions || 0,
          ".",
        ),
      actions.map((kind) =>
        el(
          "form",
          { key: kind, className: "stack", onSubmit: (e) => submit(e, kind) },
          kind === "deliver" &&
            el(
              fragment,
              null,
              el(
                "label",
                null,
                "Private delivery link (HTTPS)",
                el("input", {
                  name: "url",
                  type: "url",
                  placeholder: "https://",
                  required: true,
                  maxLength: 2048,
                }),
                el(
                  "small",
                  null,
                  "Give the business access through your file host before sharing.",
                ),
              ),
            ),
          kind === "propose" &&
            el(
              fragment,
              null,
              el(
                "label",
                null,
                "Custom quote (\u20B9)",
                el("input", {
                  name: "price",
                  type: "number",
                  min: 1,
                  max: 100000000,
                  required: true,
                  defaultValue: b.budget,
                }),
              ),
              el(
                "label",
                null,
                "Delivery days",
                el("input", {
                  name: "days",
                  type: "number",
                  min: 1,
                  max: 365,
                  required: true,
                }),
              ),
              el(
                "label",
                null,
                "Included revisions",
                el("input", {
                  name: "revisions",
                  type: "number",
                  min: 0,
                  max: 50,
                  required: true,
                }),
              ),
            ),
          ["message", "propose", "revise"].includes(kind) &&
            el(
              "label",
              null,
              kind === "message"
                ? "Message"
                : kind === "propose"
                  ? "What’s included"
                  : "What needs changing?",
              el("textarea", {
                name: "note",
                rows: 2,
                maxLength: 2000,
                required: true,
              }),
            ),
          el(
            "button",
            {
              disabled: busy,
              className: kind === "message" ? "btn white" : "btn",
            },
            busy && kind === "deliver" && upload ? "Uploading…" : labels[kind],
          ),
        ),
      ),
      error && el("p", { role: "alert" }, error),
    );
  }
}

// Tools
{
  const view = pages.Tools;

  view.Counter = Counter;
  view.Settings = Settings;
  view.Ledger = Ledger;
  view.Issue = Issue;
  view.Reports = Reports;
  const bookingViews = pages.booking;
  const dataViews = pages.data;
  const sessionViews = pages.session;
  function Counter({ value }) {
    const [display, set] = localState(value);
    effect(() => {
      if (
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof value !== "number"
      ) {
        set(value);
        return;
      }
      let frame,
        start = performance.now();
      function tick(now) {
        let t = Math.min(1, (now - start) / 550);
        set(Math.round(value * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(frame);
    }, [value]);
    return el("h3", { "aria-label": String(value) }, display);
  }
  function Settings() {
    const { d, save } = dataViews.useDB(),
      key = sessionViews.audience(d),
      prefs = d.settings[key] || {};
    function change(p) {
      d.settings[key] = { ...prefs, ...p };
      save("Preferences saved");
    }
    return el(
      "div",
      { className: "panel stack" },
      el("h3", null, "Workspace preferences"),
      el(
        "label",
        null,
        el("input", {
          type: "checkbox",
          checked: !prefs.mute,
          onChange: () => change({ mute: !prefs.mute }),
        }),
        " ",
        "Show unread notification badge",
      ),
      el(
        "label",
        null,
        el("input", {
          type: "checkbox",
          checked: !!prefs.compact,
          onChange: () => change({ compact: !prefs.compact }),
        }),
        " ",
        "Compact dashboard layout",
      ),
      el(
        "label",
        null,
        "Default reporting period",
        el(
          "select",
          {
            value: prefs.days || 7,
            onChange: (e) => change({ days: +e.target.value }),
          },
          [7, 14, 30].map((n) =>
            el("option", { key: n, value: n }, n, " days"),
          ),
        ),
      ),
      d.role === "business" &&
        el(
          "button",
          {
            className: "pill",
            onClick: () => {
              d.recent = [];
              save("Viewing history cleared");
            },
          },
          "Clear recently viewed creators",
        ),
      d.role === "admin" &&
        el(
          "label",
          null,
          el("input", {
            type: "checkbox",
            checked: !!d.freeze,
            onChange: () => {
              d.freeze = !d.freeze;
              sessionViews.record(
                d,
                d.freeze ? "Bookings paused" : "Bookings reopened",
              );
              save("", { action: "freeze", freeze: d.freeze });
            },
          }),
          " ",
          "Pause new booking requests across the marketplace",
        ),
    );
  }
  function Ledger({ list }) {
    const { d } = dataViews.useDB(),
      [filter, set] = localState("Completed");
    const rows = list.filter((b) => !filter || b.status === filter);
    function exportRows() {
      const data = [
        [
          "Booking ID",
          "Shoot date",
          "Start IST",
          "Hours",
          "Project",
          "Package",
          "Price INR",
          "Demo receipt ID",
          "Status",
        ],
        ...rows.map((b) => [
          b.id,
          b.date,
          b.time,
          b.duration || 1,
          b.title,
          b.package,
          b.price,
          b.demoReceipt?.id || "",
          b.status,
        ]),
      ];
      let csv = data
        .map((r) =>
          r
            .map((v) => {
              let t = String(v ?? "");
              if (/^\s*[=+@-]/.test(t)) t = "'" + t;
              return '"' + t.replaceAll('"', '""') + '"';
            })
            .join(","),
        )
        .join("\r\n");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob(["\ufeff" + csv], { type: "text/csv" }),
      );
      link.download = "Creater Sampark-" + dataViews.date() + ".csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
    return el(
      "div",
      { className: "panel stack" },
      el(
        "h3",
        null,
        d.role === "business"
          ? "Spending"
          : d.role === "creator"
            ? "Earnings"
            : "Booking value",
        " ",
        "history",
      ),
      el(
        "div",
        { className: "row wrapline" },
        el(
          "button",
          { className: "pill", onClick: () => set(filter ? "" : "Completed") },
          filter ? "Show all requests" : "Completed only",
        ),
        el("button", { onClick: exportRows }, "Export CSV"),
      ),
      el(
        "b",
        null,
        rows.length,
        " ",
        filter ? "completed projects" : "requests",
        " \u00B7",
        " ",
        dataViews.money(rows.reduce((n, b) => n + Number(b.price), 0)),
      ),
      rows.map((b) =>
        el(
          "div",
          { key: b.id, className: "line" },
          el(
            "b",
            null,
            b.title,
            el("small", null, b.date, " \u00B7 ", bookingViews.shootRange(b)),
          ),
          el(
            "div",
            null,
            dataViews.money(b.price),
            el("small", null, b.status),
          ),
        ),
      ),
    );
  }
  function Issue({ booking }) {
    const { d, save } = dataViews.useDB();
    const existing = d.tickets.filter((t) => t.id === booking.id);
    return el(
      "details",
      null,
      el("summary", null, "Report a booking issue"),
      existing.map((t, i) =>
        el("p", { key: i }, t.text, " \u00B7 ", t.state, " ", t.reply),
      ),
      el(
        "form",
        {
          onSubmit: (e) => {
            e.preventDefault();
            let form = e.currentTarget,
              text = String(new FormData(form).get("issue")).trim();
            if (!text) return;
            d.tickets.unshift({
              id: booking.id,
              text,
              state: "Open",
              by: d.role,
              day: dataViews.date(),
            });
            sessionViews.record(d, booking.id + " · Issue reported", booking);
            save("", { action: "issue", text, id: booking.id });
            form.reset();
          },
        },
        el("textarea", {
          name: "issue",
          required: true,
          "aria-label": "Issue description",
          placeholder: "Describe the issue",
        }),
        el("button", null, "Send to administrator"),
      ),
    );
  }
  function Reports({ select }) {
    const { d, save } = dataViews.useDB();
    return el(
      fragment,
      null,
      el(
        "div",
        { className: "panel stack" },
        el("h3", null, "Booking issues"),
        !d.tickets.length && el("small", null, "No issues reported"),
        d.tickets.map((t, i) =>
          el(
            "div",
            { className: "stack", key: t.id + i },
            el(
              "button",
              { onClick: () => select(t.id) },
              t.id,
              " \u00B7 ",
              t.by,
              " \u00B7 ",
              t.state,
            ),
            el("p", null, t.text),
            t.state === "Resolved"
              ? el("b", null, t.reply)
              : el(
                  "form",
                  {
                    onSubmit: (e) => {
                      e.preventDefault();
                      t.reply = String(
                        new FormData(e.currentTarget).get("reply"),
                      );
                      t.state = "Resolved";
                      sessionViews.record(
                        d,
                        t.id + " · Issue resolved",
                        d.bookings.find((b) => b.id === t.id),
                      );
                      save("Resolution shared", {
                        action: "resolve",
                        id: t.id,
                        key: t.key,
                        text: t.reply,
                      });
                    },
                  },
                  el("input", {
                    required: true,
                    "aria-label": "Resolution",
                    name: "reply",
                  }),
                  el("button", null, "Resolve issue"),
                ),
          ),
        ),
      ),
      el(Ledger, { list: d.bookings }),
      el(
        "details",
        null,
        el("summary", null, "Activity log"),
        d.events.map((e, i) =>
          el(
            "div",
            { className: "line", key: i },
            el("b", null, e.actor || "Demo", " \u00B7 ", e.text),
            e.day,
            " ",
            e.time,
          ),
        ),
      ),
      el("h3", null, "Review moderation"),
    );
  }
}
