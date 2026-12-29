// Site
{
  const view = pages.Site;

  view.Logo = Logo;
  view.Nav = Nav;
  view.Verified = Verified;
  view.Save = Save;
  view.useMedia = useMedia;
  view.Clip = Clip;
  view.Modal = Modal;
  view.default = Site;
  view.Missing = Missing;
  const dataViews = pages.data;
  const HomeViews = pages.Home;
  const MarketViews = pages.Market;
  const InfoViews = pages.Info;
  const FormsViews = pages.Forms;
  const DashboardViews = pages.Dashboard;
  const sessionViews = pages.session;
  function Logo() {
    return el(
      Link,
      { href: "/", className: "logo" },
      "Creater ",
      el("span", null, "Sampark"),
    );
  }
  function Nav() {
    let { path, d } = dataViews.useDB(),
      [open, toggle] = localState(false);
    return el(
      "header",
      null,
      el(
        "div",
        { className: "wrap row" },
        el(Logo, null),
        el(
          "nav",
          { className: open ? "open" : "", onClick: () => toggle(false) },
          Object.entries({
            "/": "Home",
            "/creators": "Find Creators",
            "/categories": "Categories",
            "/how-it-works": "How It Works",
          }).map(([url, label]) =>
            el(
              Link,
              {
                prefetch: false,
                key: url,
                href: url,
                className: path === url ? "active" : "",
              },
              label,
            ),
          ),
          el(
            "div",
            { className: "row actions" },
            el(
              Link,
              { href: d.role ? "/" + d.role + "/dashboard" : "/login" },
              d.role ? "Dashboard" : "Login",
            ),
            el(
              Link,
              {
                prefetch: false,
                className: "btn white",
                href: "/register/creator",
              },
              "Join as Creator",
            ),
            el(
              Link,
              { prefetch: false, className: "btn", href: "/register" },
              "Get Started",
            ),
          ),
        ),
        el(
          "button",
          {
            "aria-expanded": open,
            "aria-label": open ? "Close menu" : "Menu",
            className: "mobile",
            onClick: () => toggle(!open),
          },
          open ? "Close" : "Menu",
        ),
      ),
    );
  }
  function Verified({ c }) {
    return c.verified
      ? el("span", { className: "verifiedLabel" }, "Verified")
      : null;
  }
  function Save({ c, compare = false }) {
    let { d, save, toast } = dataViews.useDB(),
      key = compare ? "compare" : "saved",
      on = d[key].includes(c.id);
    return el(
      "button",
      {
        className: "icon " + (on ? "on" : ""),
        "aria-pressed": on,
        "aria-label": compare ? "Compare" : on ? "Saved" : "Save",
        onClick: () => {
          if (!on && compare && d.compare.length >= 3)
            return toast("Compare up to three creators");
          d[key] = on ? d[key].filter((i) => i !== c.id) : [...d[key], c.id];
          save(
            on
              ? "Removed"
              : compare
                ? "Added to comparison"
                : "Saved to favourites",
          );
        },
      },
      compare ? "Compare" : on ? "Saved" : "Save",
    );
  }
  function useMedia(src) {
    let [url, set] = localState("");
    effect(() => {
      let tmp = "",
        live = true;
      set("");
      if (src?.startsWith("local:"))
        get(src)
          .then((file) => {
            if (file && live) set((tmp = URL.createObjectURL(file)));
          })
          .catch(() => {});
      return () => {
        live = false;
        if (tmp) URL.revokeObjectURL(tmp);
      };
    }, [src]);
    return src?.startsWith("local:") ? url || undefined : src;
  }
  function Clip({ item, controls = false, auto = false }) {
    const [near, load] = localState(auto || controls);
    let src = useMedia(item.video),
      ref = reference(null);
    effect(() => {
      let v = ref.current;
      if (!v) return;
      let io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) load(true);
          if (
            !e.isIntersecting ||
            (!controls && e.intersectionRatio < 0.89) ||
            (!auto && !controls)
          )
            v.pause();
          else if (
            auto &&
            (controls ||
              !matchMedia("(prefers-reduced-motion: reduce)").matches)
          )
            v.play().catch(() => {});
        },
        { threshold: [0, 0.89] },
      );
      io.observe(v);
      return () => io.disconnect();
    }, [auto, src, controls]);
    return src
      ? el("video", {
          "aria-label": item.title,
          ref: ref,
          preload: "none",
          poster: near ? item.poster : undefined,
          src: src,
          playsInline: true,
          muted: true,
          loop: true,
          controls: controls,
        })
      : el("img", { src: item.poster, alt: item.title });
  }
  function Modal({ close, children }) {
    let ref = reference(null);
    effect(() => {
      ref.current?.showModal();
    }, []);
    return el(
      "dialog",
      {
        "aria-label": "Details",
        ref: ref,
        onCancel: close,
        onClick: (e) => {
          if (e.target === ref.current) close();
        },
      },
      el(
        "div",
        { className: "stack" },
        el(
          "button",
          { "aria-label": "Close", className: "icon close", onClick: close },
          "Close",
        ),
        children,
      ),
    );
  }
  function Player({ player, set }) {
    let { c, i, items } = player;
    const { d, save } = dataViews.useDB();
    effect(() => {
      sessionViews.track(d, c, items[i]);
      save("", {
        action: "preferences",
        settings: d.settings,
        saved: d.saved,
        recent: d.recent,
        compare: d.compare,
        view: d.views.at(-1),
      });
    }, [i]);
    let item = items[i],
      next = (n) =>
        set({ ...player, i: (i + n + items.length) % items.length });
    return el(
      Modal,
      { close: () => set(null) },
      el(
        "div",
        {
          className: "viewer",
          onTouchStart: (e) =>
            (e.currentTarget.dataset.x = String(e.touches[0].clientX)),
          onTouchEnd: (e) => {
            let dx =
              e.changedTouches[0].clientX - Number(e.currentTarget.dataset.x);
            if (Math.abs(dx) > 70) next(dx > 0 ? -1 : 1);
          },
        },
        el(Clip, { key: i, item: item, controls: true, auto: true }),
      ),
      el("strong", null, item.title),
      item.description && el("p", null, item.description),
      el(
        "div",
        { className: "row wrapline" },
        el(
          "button",
          { "aria-label": "Previous", onClick: () => next(-1) },
          "Previous",
        ),
        el(
          Link,
          { href: "/creators/" + c.slug, onClick: () => set(null) },
          c.name,
        ),
        el(Save, { c: c }),
        el("button", { "aria-label": "Next", onClick: () => next(1) }, "Next"),
      ),
    );
  }
  function Site() {
    let path = route().pathname,
      [, area = "", page = "", extra] = path.split("/"),
      directory = null,
      [state, set] = localState(readLocal),
      [msg, message] = localState(""),
      [player, show] = localState(),
      timer = reference(null);
    function toast(m) {
      message(m);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => message(""), 2500);
    }
    function readLocal() {
      try {
        return sessionViews.hydrate(
          JSON.parse(localStorage.rc || "null") || dataViews.seed(),
        );
      } catch {
        return sessionViews.hydrate(dataViews.seed());
      }
    }
    effect(() => {
      function sync(e) {
        if (e.key === "rc") set(readLocal());
      }
      window.addEventListener("storage", sync);
      return () => window.removeEventListener("storage", sync);
    }, []);
    function syncBooking(booking) {
      set((old) => ({
        ...old,
        bookings: old.bookings.map((item) =>
          item.id === booking.id ? booking : item,
        ),
      }));
    }
    const previousPath = reference(path);
    effect(() => {
      if (previousPath.current === path) return;
      previousPath.current = path;
      show(null);
      window.scrollTo(0, 0);
    }, [path]);
    const d = state;
    function save(m = "") {
      try {
        sessionViews.switchLists(d, d.bid);
        sessionStorage.bid = String(d.bid);
        sessionStorage.cid = String(d.cid);
        localStorage.rc = JSON.stringify({
          ...d,
          role: d.remember ? d.role : "",
        });
        sessionStorage.role = d.role;
        if (m) toast(m);
      } catch {
        toast("Could not save. Free browser storage and retry.");
        return false;
      }
      set({ ...d });
      return true;
    }
    let play = (c, i = 0, items = c.items) => show({ c, i, items }),
      creators = d.creators
        .filter((c) => c.status === "Approved")
        .sort((a, b) => Number(!!b.registered) - Number(!!a.registered)),
      cats = d.cats.filter((c) => c.active),
      c = d.creators.find((c) => c.slug === page || String(c.id) === page),
      dash = ["creator", "business", "admin"].includes(area);
    let body = extra
      ? null
      : dash
        ? d.role !== area ||
          (area === "creator" && !sessionViews.allowed(d.creators[d.cid])) ||
          (area === "business" && !sessionViews.allowed(d.customers[d.bid]))
          ? el(
              "main",
              { className: "narrow stack" },
              el("h1", null, "Sign in to continue"),
              el(
                "p",
                null,
                "This page requires ",
                area,
                " access. Choose a demo role or sign in with a browser demo account.",
              ),
              el(Link, { className: "btn", href: "/login" }, "Go to login"),
            )
          : el(DashboardViews.default, {
              key: area + page,
              role: area,
              page: page,
            })
        : area === "booking" && (c || page === "success")
          ? c && c.status !== "Approved"
            ? el(Missing, null)
            : el(FormsViews.Booking, {
                key: [page, false, d.role, d.bid].join(":"),
                c: c,
              })
          : area === "creators" && c
            ? c.status === "Approved" ||
              d.role === "admin" ||
              (d.role === "creator" && d.cid === c.id)
              ? el(MarketViews.Profile, { key: c.id, c: c })
              : el(Missing, null)
            : (area === "register" &&
                  ["creator", "business", ""].includes(page)) ||
                (!page && ["login", "forgot-password"].includes(area))
              ? el(FormsViews.Auth, { area: area, role: page })
              : page
                ? null
                : {
                    "": el(HomeViews.Home, null),
                    creators: el(MarketViews.Listing, null),
                    categories: el(HomeViews.Categories, null),
                    compare: el(MarketViews.Compare, null),
                    "how-it-works": el(
                      fragment,
                      null,
                      el(HomeViews.How, null),
                      el(HomeViews.FAQ, null),
                    ),
                    about: el(InfoViews.default, { page: "about" }),
                    contact: el(InfoViews.default, { page: "contact" }),
                    privacy: el(InfoViews.default, { page: "privacy" }),
                    terms: el(InfoViews.default, { page: "terms" }),
                  }[area];
    return el(
      store,
      {
        value: {
          path,
          d,
          save,
          toast,
          play,
          creators,
          cats,
          syncBooking,
          directory,
        },
      },
      el(Nav, null),
      el(
        "div",
        { key: path, className: path === "/" ? "landing" : "pageEntry" },
        body || el(Missing, null),
      ),
      !dash &&
        el(
          "footer",
          null,
          el(
            "div",
            { className: "wrap row" },
            el(
              "div",
              null,
              el(Logo, null),
              el("p", null, "Discover Creators. Create Impact."),
              el("small", null, "Local preview with sample profiles"),
            ),
            el(
              "div",
              null,
              el(Link, { href: "/creators" }, "Find Creators"),
              el(Link, { href: "/categories" }, "Categories"),
              el(Link, { href: "/compare" }, "Compare"),
            ),
            el(
              "div",
              null,
              el(Link, { href: "/register/creator" }, "Creator signup"),
              el(Link, { href: "/business/dashboard" }, "Business dashboard"),
              el(Link, { href: "/login" }, "Demo access"),
            ),
            el(
              "div",
              null,
              el(Link, { href: "/about" }, "About us"),
              el(Link, { href: "/contact" }, "Contact us"),
              el(Link, { href: "/how-it-works" }, "Help & FAQ"),
              el(Link, { href: "/privacy" }, "Privacy policy"),
              el(Link, { href: "/terms" }, "Terms & conditions"),
            ),
          ),
        ),
      (!!d.compare.length && path.includes("discover")) ||
        (!!d.compare.length && area === "creators")
        ? el(
            "div",
            { className: "tray row" },
            el(
              Link,
              { href: "/compare" },
              "Compare (",
              d.compare.length,
              "/3)",
            ),
            el(
              "button",
              {
                "aria-label": "Clear comparison",
                onClick: () => {
                  d.compare = [];
                  save();
                },
              },
              "Clear",
            ),
          )
        : null,
      player && el(Player, { player: player, set: show }),
      msg && el("div", { role: "status", className: "toast" }, msg),
    );
  }
  function Missing() {
    return el(
      "main",
      null,
      el("h1", null, "404 \u00B7 Out of frame"),
      el(Link, { className: "btn", href: "/" }, "Back home"),
    );
  }
}
