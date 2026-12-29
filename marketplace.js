// Home
{
  const view = pages.Home;

  view.Hero3D = Hero3D;
  view.SearchBar = SearchBar;
  view.Categories = Categories;
  view.How = How;
  view.FAQ = FAQ;
  view.Arrows = Arrows;
  view.Home = Home;

  const dataViews = pages.data;
  const SiteViews = pages.Site;
  const MarketViews = pages.Market;
  const avatar = (src) =>
    /^\/a\d+\.webp$/.test(src) ? src.replace("/a", "/sm-a") : src;
  function PhonePreview({ item }) {
    const [visible, setVisible] = localState(false);
    const slot = reference(null);
    effect(() => {
      if (
        matchMedia("(max-width:740px), (prefers-reduced-motion: reduce)")
          .matches
      )
        return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= 0.88) {
            setVisible(true);
            observer.disconnect();
          }
        },
        { threshold: [0.88] },
      );
      observer.observe(slot.current);
      return () => observer.disconnect();
    }, []);
    return el(
      "div",
      { className: "preview", ref: slot },
      visible
        ? el(SiteViews.Clip, { item: item, auto: true })
        : el("img", {
            src: item.poster,
            width: 480,
            height: 850,
            alt: "",
            fetchPriority: "high",
          }),
    );
  }
  function Hero3D() {
    let { d, play } = dataViews.useDB(),
      ref = reference(null),
      c = d.creators[0],
      main = {
        title: "Behind the lens · Photo reel",
        video: "/r10.mp4",
        poster: "/phone.webp",
      };
    effect(() => {
      let el = ref.current;
      const reset = () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      };
      el.addEventListener("pointerleave", reset);
      return () => el.removeEventListener("pointerleave", reset);
    }, []);
    return el(
      "div",
      {
        className: "scene",
        ref: ref,
        onPointerMove: (e) => {
          if (e.pointerType === "touch") return;
          let el = ref.current,
            r = el.getBoundingClientRect();
          el.style.setProperty(
            "--ry",
            ((e.clientX - r.left) / r.width - 0.5) * 18 + "deg",
          );
          el.style.setProperty(
            "--rx",
            (0.5 - (e.clientY - r.top) / r.height) * 12 + "deg",
          );
        },
      },
      el("div", { className: "orbit" }),
      el(
        "div",
        { className: "rig" },
        el(
          "button",
          {
            className: "phone",
            "aria-label": "Play behind the lens",
            onClick: () => play(c, 0, [main, ...c.items]),
          },
          el("div", { className: "screen" }, el(PhonePreview, { item: main })),
        ),
        [0, 1, 3, 2].map((id, i) => {
          let a = d.creators[id],
            k = [0, 2, 1, 3][i];
          return el(
            "div",
            { key: id, className: "float f" + i },
            el(
              "button",
              {
                onClick: () =>
                  play(
                    a,
                    0,
                    a.items.length
                      ? a.items
                      : [
                          {
                            title: d.cats[k].name + " · Photo reel",
                            poster: "/c" + k + ".webp",
                            video: "/r" + k + ".mp4",
                          },
                        ],
                  ),
              },
              el("img", {
                width: 300,
                height: 504,
                srcSet: "/sm-c" + k + ".webp 170w, /c" + k + ".webp 300w",
                sizes: "(max-width:740px) 22vw, 150px",
                src: "/c" + k + ".webp",
                alt: d.cats[k].name,
              }),
            ),
          );
        }),
      ),
    );
  }
  function SearchBar({ f, update }) {
    let { cats, creators } = dataViews.useDB(),
      props = (key) =>
        f
          ? {
              value: f[key] || "",
              onChange: (e) => update(key, e.target.value),
            }
          : {};
    return el(
      "form",
      {
        className: "search",
        action: "/creators",
        onSubmit: (e) => {
          e.preventDefault();
          if (!f)
            navigate(
              "/creators?" + new URLSearchParams(new FormData(e.currentTarget)),
            );
        },
      },
      el(
        "label",
        null,
        el("input", {
          "aria-label": "Search creator or service",
          list: "names",
          name: "q",
          placeholder: "Search creator or service",
          ...props("q"),
        }),
        el(
          "datalist",
          { id: "names" },
          creators.map((c) => el("option", { key: c.id }, c.name)),
        ),
      ),
      [
        [
          "city",
          "Location",
          Array.from(
            new Set([...dataViews.cities, ...creators.map((c) => c.city)]),
          ),
        ],
        ["cat", "Category", cats.map((c) => c.name)],
      ].map(([key, label, options]) =>
        el(
          "label",
          { key: key },
          el(
            "select",
            { name: key, "aria-label": label, ...props(key) },
            el("option", { value: "" }, label),
            options.map((o) => el("option", { key: o }, o)),
          ),
        ),
      ),
      el("button", { "aria-label": "Search", className: "btn" }, "Search"),
    );
  }
  // Read the actual grid tracks so previews always show complete cards.
  function usePreview(items, selector, enabled = true) {
    const section = reference(null);
    const [start, setStart] = localState(0);
    const [columns, setColumns] = localState(items.length);
    effect(() => {
      const grid = section.current?.querySelector(selector);
      if (!enabled || !grid) return;
      const observer = new ResizeObserver(() => {
        setColumns(
          getComputedStyle(grid).gridTemplateColumns.split(" ").length,
        );
      });
      observer.observe(grid);
      return () => observer.disconnect();
    }, [enabled, selector, items.length]);
    const paged = enabled && columns < items.length;
    const visible = paged
      ? Array.from(
          { length: columns },
          (_, i) => items[(start + i) % items.length],
        )
      : items;
    const controls =
      paged &&
      el(Arrows, {
        move: (step) =>
          setStart((index) => (index + step + items.length) % items.length),
      });
    return { section, visible, controls };
  }
  function Categories({ home = false }) {
    let { cats } = dataViews.useDB();
    const preview = usePreview(
      cats.slice(0, home ? 5 : undefined),
      ".cats",
      home,
    );
    return el(
      "section",
      { ref: preview.section, className: "wrap" },
      el(
        "div",
        { className: "row heading" },
        el("h2", null, "Find creators for your industry"),
        home && el(Link, { href: "/categories" }, "View all categories"),
      ),
      el(
        "div",
        { className: "cats" },
        preview.visible.map((c) => {
          return el(
            Link,
            {
              key: c.id,
              "aria-label": c.name,
              href: "/creators?cat=" + encodeURIComponent(c.name),
            },
            el("img", {
              width: 300,
              height: 504,
              loading: "lazy",
              src: c.image,
              srcSet:
                c.id < 4
                  ? "/sm-c" + c.id + ".webp 170w, " + c.image + " 300w"
                  : undefined,
              sizes: "(max-width:580px) 44vw, 270px",
              alt: c.name,
            }),
          );
        }),
      ),
      preview.controls,
    );
  }
  function How() {
    let [tab, set] = localState(0);
    return el(
      "section",
      { className: "wrap center how" },
      el("h2", null, "How it works"),
      el(
        "div",
        { className: "tabs" },
        ["For Businesses", "For Creators"].map((s, i) =>
          el(
            "button",
            {
              "aria-pressed": tab === i,
              className: tab === i ? "selected" : "",
              key: s,
              onClick: () => set(i),
            },
            s,
          ),
        ),
      ),
      el(
        "ol",
        {
          className: "steps",
          key: tab,
          "aria-label": tab ? "Creator steps" : "Business steps",
        },
        (tab
          ? [
              [
                "Create your profile",
                "Sign up as a creator. Add your city, photo and a short bio.",
              ],
              [
                "Set your rate",
                "Choose your categories, list your skills and enter your starting price.",
              ],
              [
                "Share a sample",
                "Upload a reel and cover image. Submit your profile for approval.",
              ],
              [
                "Review requests",
                "Open Bookings. Check the brief, date and location before you accept.",
              ],
              [
                "Finish the project",
                "Select Start project when work begins, then Mark completed after delivery.",
              ],
            ]
          : [
              [
                "Find a creator",
                "Open Find Creators and filter by city and category.",
              ],
              [
                "Compare their work",
                "Watch sample reels and check prices, delivery times and reviews.",
              ],
              [
                "Choose a package",
                "Sign in as a business. Pick a package and select Book Creator.",
              ],
              [
                "Send your request",
                "Add a brief, shoot date, time and location. Send the request.",
              ],
              [
                "Track your booking",
                "Check Bookings for updates. Review the creator after delivery.",
              ],
            ]
        ).map(([title, detail], i) =>
          el(
            "li",
            { key: title },
            el("b", { "aria-hidden": "true" }, i + 1),
            el("div", null, el("strong", null, title), el("p", null, detail)),
          ),
        ),
      ),
    );
  }
  function FAQ() {
    return el(
      "section",
      { className: "wrap faqLayout", "aria-labelledby": "faq-title" },
      el(
        "aside",
        { className: "creatorSpotlight" },
        el(
          "div",
          { className: "portraitFan", "aria-hidden": "true" },
          [5, 1, 6].map((id) =>
            el("img", {
              key: id,
              src: "/a" + id + ".webp",
              loading: "lazy",
              alt: "",
              width: 120,
              height: 150,
            }),
          ),
        ),
        el(
          "div",
          null,
          el("h3", null, "Meet your next creator"),
          el(Link, { href: "/creators", className: "btn" }, "Explore creators"),
        ),
      ),
      el(
        "div",
        { className: "questions" },
        el("h2", { id: "faq-title" }, "Frequently asked questions"),
        Object.entries({
          "How do I book a creator?":
            "Open a profile, select a package and send your project details. Track approval under My Bookings.",
          "How is pricing set?":
            "Creators set prices per package in rupees. Custom requests use your estimated budget.",
          "How can I register?":
            "Choose Get Started and select your role. Use fictional information for this demo.",
          "Can I upload videos?":
            "Yes. Open Portfolio in your creator dashboard to upload videos up to 50 MB each.",
          "Can I cancel?":
            "Yes, cancel pending or accepted requests from the business dashboard.",
          "How do I check availability?":
            "Open the Availability tab on a creator profile to check dates.",
        }).map(([q, a]) =>
          el(
            "details",
            { key: q, name: "marketplace-faq" },
            el("summary", null, q),
            el("p", null, a),
          ),
        ),
      ),
    );
  }
  const GalleryViews = pages.Gallery;
  function Trends() {
    const ref = reference(null),
      [visible, reveal] = localState(false);
    effect(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            reveal(true);
            observer.disconnect();
          }
        },
        { rootMargin: "200px" },
      );
      observer.observe(ref.current);
      return () => observer.disconnect();
    }, []);
    return el(
      "div",
      { ref: ref, className: "galleryStage" },
      visible
        ? el(GalleryViews.default, null)
        : el("div", {
            className: "gallery",
            role: "region",
            "aria-label": "Trending reels",
          }),
    );
  }
  function Arrows({ move }) {
    return el(
      "div",
      { className: "tabs" },
      el(
        "button",
        { "aria-label": "Previous", onClick: () => move(-1) },
        "Previous",
      ),
      el("button", { "aria-label": "Next", onClick: () => move(1) }, "Next"),
    );
  }
  function Featured() {
    const { creators } = dataViews.useDB();
    const preview = usePreview(creators.slice(0, 4), ".cards");
    return el(
      "section",
      { className: "wrap featured", ref: preview.section },
      el(
        "div",
        { className: "heading row" },
        el("h2", null, "Featured creators"),
        el(Link, { prefetch: false, href: "/creators" }, "View all creators"),
      ),
      el(MarketViews.Grid, { list: preview.visible }),
      preview.controls,
    );
  }
  function Home() {
    const [expanded, expand] = localState(false),
      edge = reference(null);
    effect(() => {
      if (matchMedia("(min-width:741px)").matches) {
        expand(true);
        return;
      }
      const observer = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            expand(true);
            observer.disconnect();
          }
        },
        { rootMargin: "0px 0px -40px" },
      );
      observer.observe(edge.current);
      return () => observer.disconnect();
    }, []);
    let { creators, d } = dataViews.useDB(),
      [t, set] = localState(0);
    return el(
      fragment,
      null,
      el(
        "div",
        { role: "main" },
        el(
          "div",
          { className: "sky" },
          el(
            "div",
            { className: "wrap hero" },
            el(
              "div",
              { className: "copy stack" },
              el(
                "span",
                { className: "eyebrow" },
                "Your next creative collaboration starts here",
              ),
              el(
                "h1",
                null,
                el("span", null, "Find the perfect"),
                el("em", null, "Reel Creator"),
                el("span", null, "for your brand."),
              ),
              el(
                "p",
                null,
                "Discover talented video creators, explore their work and book the right creative partner for your business.",
              ),
              el(SearchBar, null),
              el(
                "div",
                { className: "row ctas" },
                el(
                  Link,
                  { prefetch: false, href: "/creators", className: "btn" },
                  "Explore Creators",
                ),
                el(
                  Link,
                  {
                    prefetch: false,
                    href: "/register/creator",
                    className: "btn white",
                  },
                  "Become a Creator",
                ),
              ),
              el(
                "div",
                { className: "row stats" },
                el(
                  "div",
                  null,
                  d.creators
                    .slice(0, 5)
                    .map((c) =>
                      el("img", {
                        width: 42,
                        height: 42,
                        className: "avatar",
                        key: c.id,
                        src: avatar(c.photo),
                        alt: "",
                      }),
                    ),
                ),
                el(
                  "div",
                  null,
                  el("div", { className: "row" }, el("b", null, "Rated 4.8/5")),
                  creators.length,
                  " creators across",
                  " ",
                  new Set(creators.map((c) => c.city)).size,
                  " cities \u00B7 Demo",
                ),
              ),
            ),
            el(Hero3D, null),
          ),
        ),
        expanded
          ? el(
              fragment,
              null,
              el(Categories, { home: true }),
              el(Featured, null),
              el(Trends, null),
              el(How, null),
              el(
                "section",
                { className: "wrap benefits" },
                el(
                  "div",
                  null,
                  el("h2", null, "Why Creater Sampark?"),
                  el(
                    "dl",
                    { className: "reasons" },
                    [
                      ["Who’s nearby?", "Search by city"],
                      ["Like their style?", "Watch past reels"],
                      ["Within budget?", "Compare prices"],
                      ["A good fit?", "Read client reviews"],
                    ].map(([question, answer]) =>
                      el(
                        "div",
                        { key: question },
                        el("dt", null, question),
                        el("dd", null, answer),
                      ),
                    ),
                  ),
                ),
                el(
                  "div",
                  { className: "panel" },
                  el("h2", null, "Make reels for local businesses."),
                  el(
                    Link,
                    { className: "btn", href: "/register/creator" },
                    "Join as a Creator",
                  ),
                ),
              ),
              el(
                "section",
                { className: "wrap center" },
                el("small", null, "Demo testimonials"),
                el(
                  "h3",
                  null,
                  [
                    "“Our Pune café had a shoot lined up in a day.” — Asha",
                    "“Comparing packages made our launch budget much clearer.” — Jai",
                    "“My portfolio brings local businesses to me.” — Riya",
                  ][t],
                ),
                el(Arrows, { move: (i) => set((t + i + 3) % 3) }),
              ),
              el(FAQ, null),
            )
          : el("div", {
              ref: edge,
              style: { minHeight: "100vh" },
              "aria-hidden": "true",
            }),
      ),
    );
  }
}

// Gallery
{
  const view = pages.Gallery;

  view.default = Trends;
  const SiteViews = pages.Site;
  const HomeViews = pages.Home;
  const dataViews = pages.data;
  function Trends() {
    let { creators, play } = dataViews.useDB(),
      list = creators
        .filter((c) => c.items.length)
        .sort(
          (a, b) =>
            Number(b.items[0].video.startsWith("/r")) * -1 +
            Number(a.items[0].video.startsWith("/r")),
        ),
      [n, set] = localState(0),
      move = (i) => set((n + i + list.length) % list.length);
    return !list.length
      ? null
      : el(
          "section",
          { className: "wrap center" },
          el("h2", null, "Trending reels"),
          el(
            "div",
            {
              className: "gallery",
              onTouchStart: (e) =>
                (e.currentTarget.startX = e.touches[0].clientX),
              onTouchEnd: (e) => {
                let dx = e.changedTouches[0].clientX - e.currentTarget.startX;
                if (Math.abs(dx) > 35) move(dx > 0 ? -1 : 1);
              },
            },
            [-2, -1, 0, 1, 2].map((i) => {
              let c = list[(n + i + list.length * 3) % list.length];
              return el(
                "button",
                {
                  "aria-label": (i ? "Show " : "Play ") + c.name,
                  "data-distance": Math.abs(i),
                  key: list.length >= 5 ? c.id : c.id + "-" + i,
                  style: {
                    transform:
                      "translateX(" +
                      i * 88 +
                      "%) rotateY(" +
                      i * -18 +
                      "deg) scale(" +
                      (1 - Math.abs(i) * 0.14) +
                      ")",
                    zIndex: 4 - Math.abs(i),
                  },
                  onClick: () => (i ? move(i) : play(c)),
                },
                el(SiteViews.Clip, { item: c.items[0], auto: !i }),
              );
            }),
          ),
          el(HomeViews.Arrows, { move: move }),
        );
  }
}

// Market
{
  const view = pages.Market;

  view.ready = view.offers = void 0;
  view.Identity = Identity;
  view.Thumb = Thumb;
  view.Grid = Grid;
  view.Listing = Listing;
  view.Package = Package;
  view.Profile = Profile;
  view.Compare = Compare;

  const dataViews = pages.data;
  const bookingViews = pages.booking;
  const sessionViews = pages.session;
  const HomeViews = pages.Home;
  const SiteViews = pages.Site;
  const offers = (c) =>
    c.packages.filter((p) => p.active).sort((a, b) => a.price - b.price);
  view.offers = offers;
  const ready = (c, day, d, time = "", exclude = "", duration = 1) =>
    c.status === "Approved" &&
    c.available &&
    !c.blocked.includes(day) &&
    (!time ||
      (!!bookingViews.finish(time, duration) &&
        bookingViews
          .hoursUsed(time, duration)
          .every((slot) => !c.blocked.includes(day + slot)) &&
        !d.busy?.some(
          ([id, date, start, length]) =>
            id === c.id &&
            date === day &&
            !d.bookings.some(
              (b) =>
                b.id === exclude &&
                b.cid === id &&
                b.date === date &&
                b.time === start &&
                ["Accepted", "In Progress"].includes(b.status),
            ) &&
            bookingViews.overlaps(time, duration, start, length),
        ) &&
        !d.bookings.some(
          (b) =>
            b.cid === c.id &&
            b.date === day &&
            b.id !== exclude &&
            ["Accepted", "In Progress"].includes(b.status) &&
            bookingViews.overlaps(time, duration, b.time, b.duration),
        )));
  view.ready = ready;
  function Identity({ c }) {
    return el(
      Link,
      { className: "identity row", href: "/creators/" + c.slug },
      el("img", {
        width: 42,
        height: 42,
        loading: "lazy",
        className: "avatar",
        src: c.photo,
        alt: "",
      }),
      el(
        "div",
        null,
        el(
          "strong",
          null,
          c.name,
          el(SiteViews.Verified, { c: c }),
          !c.registered && el("span", { className: "verifiedLabel" }, "Sample"),
        ),
        el(
          "small",
          null,
          c.city,
          " \u00B7 ",
          Number(c.rating).toFixed(1),
          "/5 (",
          c.reviews.length,
          ")",
        ),
      ),
    );
  }
  function Thumb({ c, i = 0 }) {
    let { play } = dataViews.useDB(),
      [hover, set] = localState(false),
      item = c.items[i];
    return item
      ? el(
          "button",
          {
            className: "thumb",
            "aria-label": "Play " + item.title,
            onMouseEnter: () => set(true),
            onMouseLeave: () => set(false),
            onClick: () => play(c, i),
          },
          hover || !item.poster
            ? el(SiteViews.Clip, { item: item, auto: hover })
            : el("img", {
                width: 300,
                height: 504,
                loading: "lazy",
                src: item.poster,
                alt: "",
              }),
        )
      : el("img", { className: "thumb", src: c.cover, alt: "" });
  }
  function Grid({ list, rows = false }) {
    let { d } = dataViews.useDB();
    return list.length
      ? el(
          "div",
          { className: "cards " + (rows ? "rows" : "") },
          list.map((c) =>
            el(
              "article",
              { key: c.id, className: "card" },
              el(Thumb, { c: c }),
              el(
                "div",
                { className: "stack" },
                el(Identity, { c: c }),
                el(
                  "small",
                  null,
                  c.cats.map((id) => d.cats[id].name).join(" · "),
                ),
                el(
                  "div",
                  { className: "row between" },
                  el(
                    "b",
                    null,
                    view.offers(c)[0]
                      ? "From " + dataViews.money(view.offers(c)[0].price)
                      : "Custom quote",
                  ),
                  el(
                    "small",
                    { className: c.available ? "green" : "" },
                    c.available ? "Available" : "Away",
                  ),
                ),
                el(
                  "div",
                  { className: "tools" },
                  el(
                    Link,
                    { className: "btn white", href: "/creators/" + c.slug },
                    "View Profile",
                  ),
                  el(SiteViews.Save, { c: c }),
                  el(SiteViews.Save, { c: c, compare: true }),
                ),
                d.saved.includes(c.id) &&
                  c.available &&
                  el(Link, { href: "/booking/" + c.id }, "Book creator"),
              ),
            ),
          ),
        )
      : el(
          "div",
          { className: "panel" },
          "No creators here yet. ",
          el(Link, { href: "/creators" }, "Browse all creators"),
        );
  }
  function Listing() {
    let { creators, d, cats } = dataViews.useDB(),
      params = new URLSearchParams(route().search),
      [f, set] = localState(() =>
        Object.fromEntries(
          [...params].filter(
            ([k, v]) =>
              v &&
              [
                "q",
                "cat",
                "city",
                "min",
                "max",
                "rating",
                "experience",
                "days",
                "language",
                "available",
                "verified",
              ].includes(k),
          ),
        ),
      ),
      [sort, order] = localState(params.get("sort") || "Recommended"),
      [rows, changeLayout] = localState(params.get("view") === "list"),
      [open, toggle] = localState(false),
      [limit, more] = localState(8);
    effect(() => {
      const query = new URLSearchParams();
      for (const key of Object.keys(f))
        if (f[key]) query.set(key, String(f[key]));
      if (sort !== "Recommended") query.set("sort", sort);
      if (rows) query.set("view", "list");
      const search = query.toString();
      if (search !== route().search.slice(1))
        window.history.replaceState(
          null,
          "",
          "#" + route().pathname + (search ? "?" + search : "") + route().hash,
        );
    }, [f, sort, rows]);
    function update(k, v) {
      set({ ...f, [k]: v });
      more(8);
    }
    let price = (c) => view.offers(c)[0]?.price ?? Infinity;
    let list = creators
      .filter((c) => {
        let tags = c.cats.map((i) => d.cats[i].name);
        return (
          [c.name, c.city, c.skills, c.bio, ...tags]
            .join(" ")
            .toLowerCase()
            .includes(f.q?.trim().toLowerCase() || "") &&
          (!f.city || f.city === c.city) &&
          (!f.cat || tags.includes(f.cat)) &&
          (!f.max || price(c) <= +f.max) &&
          (!f.min || price(c) >= +f.min) &&
          (!f.rating || c.rating >= +f.rating) &&
          (!f.experience || c.experience >= +f.experience) &&
          (!f.days || view.offers(c).some((p) => p.days <= +f.days)) &&
          (!f.language || c.languages.includes(f.language)) &&
          (!f.available || c.available) &&
          (!f.verified || c.verified)
        );
      })
      .sort(
        (a, b) =>
          ({
            "Highest Rated": b.rating - a.rating,
            "Price Low to High": price(a) - price(b),
            "Price High to Low": price(b) - price(a),
            "Most Experienced": b.experience - a.experience,
            "Recently Added": b.id - a.id,
          })[sort] || 0,
      );
    let filters = el(
      "div",
      { className: "stack" },
      el(
        "div",
        { className: "row between" },
        el("strong", null, "Filters"),
        el("button", { onClick: () => set({}) }, "Clear all"),
      ),
      Object.entries({
        cat: ["Category", ...cats.map((c) => c.name)],
        city: ["City", ...Array.from(new Set(creators.map((c) => c.city)))],
        rating: ["Minimum rating", 4, 4.5, 4.8],
        experience: ["Experience (years)", 2, 5, 7],
        days: ["Delivery within days", 1, 3, 5, 7],
        language: [
          "Language",
          ...Array.from(
            new Set(creators.flatMap((c) => c.languages.split(/,\s*/))),
          ),
        ],
      }).map(([key, [label, ...options]]) =>
        el(
          "label",
          { key: key },
          label,
          el(
            "select",
            {
              value: f[key] || "",
              onChange: (e) => update(key, e.target.value),
            },
            el("option", { value: "" }, "All"),
            options.map((x) => el("option", { key: x }, x)),
          ),
        ),
      ),
      ["min", "max"].map((k) =>
        el(
          "label",
          { key: k },
          k === "min" ? "Minimum" : "Maximum",
          " budget (\u20B9)",
          el("input", {
            type: "number",
            min: "0",
            value: f[k] || "",
            onChange: (e) => update(k, e.target.value),
          }),
        ),
      ),
      ["available", "verified"].map((k) =>
        el(
          "label",
          { key: k },
          el("input", {
            type: "checkbox",
            checked: !!f[k],
            onChange: (e) => update(k, e.target.checked),
          }),
          " ",
          k,
          " only",
        ),
      ),
      el(
        "button",
        { className: "btn mobile", onClick: () => toggle(false) },
        "Show ",
        list.length,
        " results",
      ),
    );
    return el(
      "main",
      { className: "listing stack" },
      el("h1", null, "Find creators"),
      el(HomeViews.SearchBar, { f: f, update: update }),
      el(
        "div",
        { className: "row wrapline" },
        Object.keys(f)
          .filter((k) => f[k])
          .map((k) =>
            el(
              "button",
              { className: "pill", key: k, onClick: () => update(k, "") },
              k,
              " ",
              f[k],
              " Remove",
            ),
          ),
      ),
      el(
        "div",
        { className: "market" },
        el("aside", null, filters),
        open && el(SiteViews.Modal, { close: () => toggle(false) }, filters),
        el(
          "div",
          null,
          el(
            "div",
            { className: "row heading sort" },
            el("b", null, list.length, " creators"),
            el(
              "button",
              {
                "aria-label": "Filters",
                className: "mobile",
                onClick: () => toggle(true),
              },
              "Filters",
            ),
            el(
              "select",
              {
                "aria-label": "Sort",
                value: sort,
                onChange: (e) => order(e.target.value),
              },
              [
                "Recommended",
                "Highest Rated",
                "Price Low to High",
                "Price High to Low",
                "Most Experienced",
                "Recently Added",
              ].map((s) => el("option", { key: s }, s)),
            ),
            el(
              "button",
              {
                "aria-label": rows ? "Grid view" : "List view",
                onClick: () => changeLayout(!rows),
              },
              rows ? "Grid" : "List",
            ),
          ),
          list.length
            ? el(Grid, { list: list.slice(0, limit), rows: rows })
            : el(
                "button",
                { className: "btn", onClick: () => set({}) },
                "No matches \u00B7 Clear filters",
              ),
          limit < list.length &&
            el(
              "button",
              { className: "btn mt-6", onClick: () => more(limit + 8) },
              "Load more",
            ),
        ),
      ),
    );
  }
  function Package({ p }) {
    return el(
      "div",
      { className: "stack" },
      el("strong", null, p.name, " \u00B7 ", dataViews.money(p.price)),
      p.details,
      el(
        "small",
        null,
        p.reels,
        " reel(s) \u00B7 ",
        p.revisions,
        " revision(s) \u00B7 ",
        p.days,
        " days",
      ),
    );
  }
  function Profile({ c }) {
    let { d, save, creators, toast } = dataViews.useDB(),
      [tab, set] = localState("Overview"),
      [filter, choose] = localState(""),
      [idx, pick] = localState(0),
      [day, select] = localState(""),
      ps = view.offers(c),
      p = ps[idx];
    effect(() => {
      sessionViews.track(d, c);
      d.recent = [c.id, ...d.recent.filter((i) => i !== c.id)].slice(0, 4);
      save("", {
        action: "preferences",
        settings: d.settings,
        saved: d.saved,
        recent: d.recent,
        compare: d.compare,
        view: d.views.at(-1),
      });
    }, []);
    let calendar = el(
      "label",
      null,
      "Shooting date",
      el("input", {
        type: "date",
        min: dataViews.date(),
        value: day,
        onChange: (e) => select(e.target.value),
      }),
      day &&
        (view.ready(c, day, d) ? "Check a time when booking" : "Unavailable"),
      day &&
        p &&
        view.ready(c, day, d) &&
        el(
          "small",
          null,
          "Estimated delivery \u00B7 ",
          bookingViews.delivery(day, p.days),
        ),
    );
    let gallery = el(
      "div",
      { className: "cards samples" },
      !c.items.length && el("p", null, "No samples yet."),
      c.items.map((it, i) =>
        !filter || it.cat == filter ? el(Thumb, { key: i, c: c, i: i }) : null,
      ),
    );
    return el(
      "main",
      { className: "stack profile" },
      el("img", { src: c.cover, className: "cover", alt: "" }),
      el(
        "div",
        { className: "row wrapline" },
        el(Identity, { c: c }),
        el(SiteViews.Save, { c: c }),
        el(SiteViews.Save, { c: c, compare: true }),
        el(
          "button",
          {
            "aria-label": "Copy link",
            onClick: () =>
              navigator.clipboard
                .writeText(location.href)
                .then(() => toast("Profile link copied"))
                .catch(() => toast(location.href)),
          },
          "Copy link",
        ),
      ),
      el(
        "div",
        { className: "split" },
        el(
          "div",
          { className: "stack" },
          el(
            "div",
            { className: "tabs" },
            [
              "Overview",
              "Portfolio",
              "Packages",
              "Reviews",
              "Availability",
            ].map((t) =>
              el(
                "button",
                {
                  className: t === tab ? "selected" : "",
                  key: t,
                  onClick: () => set(t),
                },
                t,
              ),
            ),
          ),
          tab === "Overview"
            ? el(
                fragment,
                null,
                el("h3", null, "About ", c.name),
                el("p", null, c.bio),
                el("b", null, c.experience, " years \u00B7 ", c.languages),
                el(
                  "p",
                  null,
                  c.cats.map((i) => d.cats[i].name).join(" • "),
                  el("br", null),
                  c.equipment,
                  " \u00B7 ",
                  c.skills,
                  el("br", null),
                  "Serving ",
                  c.locations || c.city,
                ),
                c.social?.startsWith("https://") &&
                  el("a", { href: c.social }, "Social profile"),
                gallery,
              )
            : tab === "Portfolio"
              ? el(
                  fragment,
                  null,
                  el(
                    "select",
                    {
                      "aria-label": "Portfolio category",
                      onChange: (e) => choose(e.target.value),
                      value: filter,
                    },
                    el("option", { value: "" }, "All categories"),
                    Array.from(new Set(c.items.map((it) => it.cat))).map((id) =>
                      el("option", { value: id, key: id }, d.cats[id].name),
                    ),
                  ),
                  gallery,
                )
              : tab === "Packages"
                ? ps.map((p, i) =>
                    el(
                      "button",
                      { className: "panel", key: i, onClick: () => pick(i) },
                      el(Package, { p: p }),
                    ),
                  )
                : tab === "Reviews"
                  ? c.reviews.map((r, i) =>
                      el(
                        "div",
                        { className: "panel", key: i },
                        r.name,
                        " \u00B7 ",
                        r.rating,
                        "/5",
                        el("p", null, r.text),
                      ),
                    )
                  : calendar,
        ),
        el(
          "aside",
          { className: "panel stack" },
          el(
            "h3",
            null,
            ps.length ? "From " + dataViews.money(ps[0].price) : "Custom quote",
          ),
          el(
            "select",
            {
              "aria-label": "Package",
              value: idx,
              onChange: (e) => pick(+e.target.value),
            },
            [...ps, { name: "Custom" }].map((p, i) =>
              el("option", { value: i, key: i }, p.name),
            ),
          ),
          p && el(Package, { p: p }),
          calendar,
          view.ready(c, day, d)
            ? el(
                Link,
                {
                  className: "btn book",
                  href: "/booking/" + c.id + "?p=" + idx + "&date=" + day,
                },
                "Book Creator",
              )
            : el("b", null, "Unavailable"),
        ),
      ),
      el("h2", null, "Related creators"),
      el(Grid, {
        list: creators
          .filter(
            (a) => a.id !== c.id && a.cats.some((i) => c.cats.includes(i)),
          )
          .slice(0, 4),
      }),
    );
  }
  function Compare() {
    let { d, save } = dataViews.useDB();
    return el(
      "main",
      { className: "stack" },
      el("h1", null, "Compare creators"),
      el(Link, { href: "/creators" }, "Choose creators to compare"),
      el(
        "div",
        { className: "comparison" },
        d.compare.map((id) => {
          let c = d.creators[id];
          return el(
            "div",
            { className: "panel stack", key: id },
            el(Identity, { c: c }),
            el(Thumb, { c: c }),
            el(
              "b",
              null,
              c.experience,
              " years \u00B7 ",
              c.available ? "Available" : "Away",
            ),
            c.cats.map((i) => d.cats[i].name).join(", "),
            view.offers(c).map((p, i) => el(Package, { p: p, key: i })),
            el(Link, { href: "/creators/" + c.slug }, "View Profile"),
            el(
              Link,
              { className: "btn", href: "/booking/" + id },
              "Book Creator",
            ),
            el(
              "button",
              {
                onClick: () => {
                  d.compare = d.compare.filter((x) => x !== id);
                  save("Removed");
                },
              },
              "Remove creator",
            ),
            el(
              Link,
              {
                href: "/creators",
                onClick: () => {
                  d.compare = d.compare.filter((x) => x !== id);
                  save();
                },
              },
              "Replace creator",
            ),
          );
        }),
      ),
    );
  }
}

// Forms
{
  const view = pages.Forms;

  view.labels = void 0;
  view.Fields = Fields;
  view.Tags = Tags;
  view.Upload = Upload;
  view.Summary = Summary;
  view.Auth = Auth;
  view.Booking = Booking;
  const bookingViews = pages.booking;
  const sessionViews = pages.session;
  const dataViews = pages.data;
  const HomeViews = pages.Home;
  const MarketViews = pages.Market;
  const SiteViews = pages.Site;
  view.labels = {
    name: "Full name",
    phone: "Mobile number",
    bio: "Professional biography",
    experience: "Experience (years)",
    business: "Business name",
    type: "Customer type",
    social: "Social link (optional)",
    price: "Price (₹)",
    confirm: "Confirm password",
    title: "Project title",
    description: "Project description",
    time: "Start time (IST)",
    duration: "Shoot duration (hours)",
    date: "Shooting date",
    location: "Location",
    budget: "Expected budget (₹)",
    reference: "Reference URL (optional)",
    notes: "Additional instructions (optional)",
    reels: "Number of reels",
    days: "Delivery days",
    locations: "Service locations",
    work: "Portfolio title",
  };
  function Fields({ keys, x, change, fixedReels = false }) {
    let [show, toggle] = localState(false),
      { cats } = dataViews.useDB();
    return el(
      fragment,
      null,
      keys
        .split(" ")
        .filter(Boolean)
        .map((key) => {
          let type = ["email", "date", "time"].includes(key)
            ? key
            : [
                  "price",
                  "experience",
                  "days",
                  "revisions",
                  "budget",
                  "reels",
                ].includes(key)
              ? "number"
              : ["password", "confirm"].includes(key) && !show
                ? "password"
                : ["social", "reference"].includes(key)
                  ? "url"
                  : "text";
          let props = {
            required:
              ![
                "reference",
                "notes",
                "social",
                "preferences",
                "locations",
                "address",
              ].includes(key) &&
              !(key === "business" && x.type === "Individual"),
            value: x[key] ?? "",
            onChange: (e) => change({ [key]: e.target.value }),
            name: key,
          };
          return el(
            "label",
            { key: key },
            view.labels[key] || key[0].toUpperCase() + key.slice(1),
            key === "type" || key === "industry"
              ? el(
                  "select",
                  { ...props },
                  el("option", { value: "" }, "Choose\u2026"),
                  (key === "type"
                    ? ["Business", "Individual"]
                    : [...cats.map((c) => c.name), "Other"]
                  ).map((s) => el("option", { key: s }, s)),
                )
              : ["bio", "description", "notes"].includes(key)
                ? el("textarea", { ...props })
                : el("input", {
                    ...props,
                    type: type,
                    readOnly: key === "reels" && fixedReels,
                    min:
                      type === "date"
                        ? dataViews.date()
                        : ["revisions", "experience"].includes(key)
                          ? 0
                          : 1,
                    minLength: key === "password" ? 6 : undefined,
                    pattern: key === "phone" ? "[0-9]{10}" : undefined,
                    placeholder:
                      key === "phone"
                        ? "10 digits"
                        : key === "password"
                          ? "6+ characters · use dummy data"
                          : "",
                  }),
          );
        }),
      keys.includes("password") &&
        el(
          "button",
          { type: "button", onClick: () => toggle(!show) },
          show ? "Hide" : "Show",
          " password",
        ),
    );
  }
  function Tags({ x, change }) {
    let { cats } = dataViews.useDB();
    return el(
      "div",
      { className: "row wrapline" },
      cats.map((c) =>
        el(
          "button",
          {
            type: "button",
            className: "pill " + (x.cats.includes(c.id) ? "selected" : ""),
            key: c.id,
            onClick: () =>
              change({
                cats: x.cats.includes(c.id)
                  ? x.cats.filter((i) => i !== c.id)
                  : [...x.cats, c.id],
              }),
          },
          c.name,
        ),
      ),
    );
  }
  function Upload({ field, x, change }) {
    let { toast } = dataViews.useDB(),
      [busy, setBusy] = localState(false),
      [progress, advance] = localState(0),
      video = field === "video";
    async function read(file) {
      if (!file) return;
      if (
        file.size > (video ? 50 : 5) * 1024 ** 2 ||
        !(video ? /^video\/(mp4|webm)$/ : /^image\/(jpeg|png|webp)$/).test(
          file.type,
        )
      )
        return toast("Use MP4/WebM under 50 MB or JPG/PNG/WebP under 5 MB");
      setBusy(true);
      advance(10);
      try {
        if (video) {
          let key = "local:" + crypto.randomUUID();
          let probe = document.createElement("video"),
            url = URL.createObjectURL(file);
          try {
            await new Promise((resolve, reject) => {
              probe.onloadeddata = () =>
                probe.videoWidth ? resolve() : reject();
              probe.onerror = reject;
              probe.src = url;
            });
            advance(55);
            let frame = document.createElement("canvas");
            frame.width = 320;
            frame.height = Math.min(
              580,
              (320 * probe.videoHeight) / probe.videoWidth,
            );
            frame
              .getContext("2d")
              .drawImage(probe, 0, 0, frame.width, frame.height);
            await set(key, file);
            advance(100);
            change({ video: key, poster: frame.toDataURL("image/jpeg", 0.78) });
          } finally {
            URL.revokeObjectURL(url);
          }
        } else {
          let bitmap = await createImageBitmap(file),
            canvas = document.createElement("canvas");
          canvas.width = Math.min(700, bitmap.width);
          canvas.height = Math.min(
            1200,
            (canvas.width * bitmap.height) / bitmap.width,
          );
          canvas
            .getContext("2d")
            .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          change({ [field]: canvas.toDataURL("image/jpeg", 0.78) });
        }
      } catch {
        toast("Could not save file. Check format and browser space.");
      } finally {
        setBusy(false);
      }
    }
    return el(
      "label",
      {
        className: "drop",
        onDragOver: (e) => e.preventDefault(),
        onDrop: (e) => {
          e.preventDefault();
          read(e.dataTransfer.files[0]);
        },
      },
      field === "poster" ? "Thumbnail" : field,
      " \u00B7 Drop or choose",
      el("input", {
        type: "file",
        disabled: busy,
        accept: video
          ? "video/mp4,video/webm"
          : "image/jpeg,image/png,image/webp",
        onChange: (e) => read(e.target.files?.[0]),
      }),
      busy
        ? el("progress", {
            value: progress,
            max: 100,
            "aria-label": "Saving media",
          })
        : x[field] &&
            (video
              ? el(SiteViews.Clip, { item: x, controls: true })
              : el("img", { src: x[field], alt: field })),
    );
  }
  function Summary({ x }) {
    return el(
      "div",
      null,
      Object.entries(x)
        .filter(
          ([k, v]) =>
            ![
              "password",
              "confirm",
              "video",
              "poster",
              "cover",
              "photo",
              "cats",
              "cid",
              "bid",
              "history",
              "createdAt",
              "scheduleVersion",
              "awaitingReview",
              "revisionsUsed",
            ].includes(k) &&
            v !== "" &&
            typeof v !== "object",
        )
        .map(([k, v]) =>
          el(
            "div",
            { className: "line", key: k },
            el("b", null, view.labels[k] || k),
            " ",
            ["price", "budget"].includes(k) ? dataViews.money(v) : String(v),
          ),
        ),
    );
  }
  function bookingReturn() {
    const target = new URLSearchParams(route().search).get("resume") || "";
    return /^\/booking\/\d+\?p=\d+&date=(?:\d{4}-\d{2}-\d{2})?$/.test(target)
      ? target
      : "";
  }
  function Auth({ area, role }) {
    const resume = bookingReturn();

    const carry = resume ? "?resume=" + encodeURIComponent(resume) : "";
    const destination = (r) =>
      r === "business" && resume ? resume : "/" + r + "/dashboard";
    let { d, save, toast } = dataViews.useDB(),
      [step, next] = localState(0),
      [x, update] = localState({ cats: [] }),
      change = (o) => update((prev) => ({ ...prev, ...o })),
      creator = role === "creator",
      login = area === "login",
      forgot = area === "forgot-password",
      selection = !role && !login && !forgot,
      [error, warn] = localState(""),
      register = (name, options) => ({ name, ...options });
    const busy = false;
    async function enter(role, demo = false) {
      if (demo && role !== "admin") {
        let creator = role === "creator",
          key = creator ? "cid" : "bid",
          list = creator ? d.creators : d.customers;
        let account =
          list.find(
            (a) => a.id === d[key] && sessionViews.allowed(a) && !a.registered,
          ) || list.find((a) => sessionViews.allowed(a) && !a.registered);
        if (!account) return warn("No active demo accounts");
        d[key] = account.id;
      }
      d.role = role;
      d.remember = !!x.remember;
      if (!save()) return;
      navigate(destination(role));
    }
    async function submit(e) {
      e.preventDefault();
      warn("");
      const email = x.email?.trim().toLowerCase();
      if (forgot) {
        if (x.password !== x.confirm) return warn("Passwords must match");
        for (let [r, list] of [
          ["creator", d.creators],
          ["business", d.customers],
        ]) {
          let a = list.find((a) => a.email?.toLowerCase() === email);
          if (!a) continue;
          if (!a.registered && a.id < (r === "creator" ? 24 : 12))
            return warn("Use the demo access buttons for sample accounts.");
          try {
            await sessionViews.passwordCheck(r + a.id, x.password, true);
            a.registered = true;
            save();
            return warn("Demo password reset on this device. Return to login.");
          } catch {
            return warn("Local storage unavailable");
          }
        }
        return warn("Registered email required");
      }
      if (login) {
        for (let [r, list] of [
          ["creator", d.creators],
          ["business", d.customers],
        ]) {
          let a = list.find((a) => a.email?.toLowerCase() === email);
          if (a) {
            if (["Suspended", "Rejected"].includes(a.status))
              return warn(a.status);
            try {
              if (!(await sessionViews.passwordCheck(r + a.id, x.password)))
                return warn(
                  "Invalid password. For sample accounts use Demo access.",
                );
            } catch {
              return warn("Local storage unavailable");
            }
            d[r === "creator" ? "cid" : "bid"] = a.id;
            return enter(r);
          }
        }
        return warn("Email not registered. Try demo access below.");
      }
      if (x.password !== x.confirm) return warn("Passwords must match");
      if (
        [...d.creators, ...d.customers].some(
          (a) => a.email?.toLowerCase() === email,
        )
      )
        return warn("Email already registered");
      if (creator && step === 1 && !x.photo)
        return warn("Choose a profile photograph");
      if (creator && step === 2 && !x.cats.length)
        return warn("Choose a category");
      if (creator && step === 3 && !x.video)
        return warn("Upload a portfolio video");
      if (creator && step < 4) return next(step + 1);
      let { password, confirm, video, poster, work, price, ...profile } = x;
      try {
        await sessionViews.passwordCheck(
          role + (creator ? d.creators.length : d.customers.length),
          password,
          true,
        );
      } catch {
        return warn("Unable to save the demo account in this browser");
      }
      profile.email = email;
      profile.registered = true;
      profile.joined = dataViews.date();
      if (creator) {
        d.cid = d.creators.length;
        d.creators.push({
          ...profile,
          id: d.cid,
          slug: "creator-" + d.cid,
          photo: x.photo,
          cover: poster || d.cats[x.cats[0]].image,
          available: true,
          verified: false,
          blocked: [],
          status: "Pending",
          packages: dataViews.packages(price),
          items: [{ video, poster, title: work, cat: x.cats[0] }],
          reviews: [],
          rating: 0,
        });
        sessionViews.record(d, x.name + " applied as creator", { cid: d.cid });
      } else {
        d.bid = d.customers.length;
        sessionViews.record(d, x.name + " registered", { bid: d.bid });
        d.customers.push({
          ...profile,
          business: x.business || x.name,
          id: d.bid,
          status: "Active",
        });
      }
      enter(role);
    }
    return el(
      "div",
      { className: "sky" },
      el(
        "main",
        { className: "auth" },
        el(
          "form",
          { className: "panel stack", onSubmit: submit },
          el("small", null, "Browser demo · Use fictional details only"),
          el(
            "h2",
            null,
            selection
              ? "Join Creater Sampark"
              : login
                ? "Welcome back"
                : forgot
                  ? "Forgot password"
                  : creator
                    ? [
                        "Creator signup",
                        "About you",
                        "Your services",
                        "First reel",
                        "Review profile",
                      ][step] +
                      " · " +
                      (step + 1) +
                      "/5"
                    : "Business signup",
          ),
          resume &&
            el(
              "p",
              null,
              "Sign in or register as a business to return to your selected creator, package and date.",
            ),
          selection
            ? el(
                fragment,
                null,
                el(
                  Link,
                  { className: "btn", href: "/register/creator" },
                  "I am a Creator",
                ),
                el(
                  Link,
                  {
                    className: "btn white",
                    href: "/register/business" + carry,
                  },
                  "I want to hire a Creator",
                ),
              )
            : el(
                fragment,
                null,
                forgot &&
                  el(
                    "p",
                    null,
                    "Local demo reset only. Enter your registered email and a new dummy password. No email is sent.",
                  ),
                el(Fields, {
                  keys: login
                    ? "email password"
                    : forgot
                      ? "email password confirm"
                      : creator
                        ? [
                            "name email phone password confirm",
                            "city state languages experience bio",
                            "skills equipment price social",
                            "work",
                            "",
                          ][step]
                        : "type name business industry email phone location password confirm",
                  x: x,
                  change: change,
                }),
                creator &&
                  (step === 1
                    ? el(Upload, { field: "photo", x: x, change: change })
                    : step === 2
                      ? el(Tags, { x: x, change: change })
                      : step === 3
                        ? el(
                            fragment,
                            null,
                            el(Upload, {
                              field: "video",
                              x: x,
                              change: change,
                            }),
                            el(Upload, {
                              field: "poster",
                              x: x,
                              change: change,
                            }),
                          )
                        : step === 4
                          ? el(
                              fragment,
                              null,
                              el(Summary, { x: x }),
                              el(
                                "b",
                                null,
                                x.cats.map((i) => d.cats[i].name).join(", "),
                              ),
                              el(
                                "div",
                                { className: "mini" },
                                el(SiteViews.Clip, { item: x, controls: true }),
                              ),
                              el(
                                "p",
                                null,
                                "After approval, visitors can see your profile, portfolio, prices and social link. Only use sample details.",
                              ),
                            )
                          : null),
                login &&
                  el(
                    fragment,
                    null,
                    el(
                      "label",
                      null,
                      el("input", {
                        type: "checkbox",
                        ...register("remember", {
                          onChange: (e) =>
                            change({ remember: e.target.checked }),
                        }),
                      }),
                      " ",
                      "Remember me",
                    ),
                    el(
                      Link,
                      { href: "/forgot-password" + carry },
                      "Forgot password?",
                    ),
                  ),
                error && el("p", { role: "alert" }, error),
                el(
                  "button",
                  { className: "btn", disabled: busy },
                  busy
                    ? "Saving…"
                    : login
                      ? "Login"
                      : forgot
                        ? "Reset demo password"
                        : creator && step < 4
                          ? "Continue"
                          : "Complete registration",
                ),
                step > 0 &&
                  el(
                    "button",
                    { type: "button", onClick: () => next(step - 1) },
                    "Back",
                  ),
              ),

          el(
            Link,
            { href: (login ? "/register" : "/login") + carry },
            login ? "Sign up" : "Go to login",
          ),
          login &&
            el(
              fragment,
              null,
              el("b", null, "Demo access"),
              el("small", null, "Explore a sample account on this device."),
              el(
                "div",
                { className: "row wrapline" },
                ["creator", "business", "admin"].map((r) =>
                  el(
                    "button",
                    {
                      type: "button",
                      className: "pill capitalize",
                      key: r,
                      onClick: () => enter(r, true),
                    },
                    r === "admin" ? "Administrator" : r,
                  ),
                ),
              ),
            ),
        ),
        el(HomeViews.Hero3D, null),
      ),
    );
  }
  function Booking({ c }) {
    const [sending, send] = localState(false),
      [problem, fail] = localState(""),
      retry = reference(""),
      lock = reference(false);
    const heading = reference(null);
    let { d, save, toast, path } = dataViews.useDB(),
      params = new URLSearchParams(route().search),
      [i, pick] = localState(() => {
        const n = Number(params.get("p"));
        return c &&
          Number.isInteger(n) &&
          n >= 0 &&
          n <= MarketViews.offers(c).length
          ? n
          : 0;
      }),
      [s, next] = localState(0),
      [x, setX] = localState(() => {
        const a =
          d.role === "business" && d.customers[d.bid]?.registered
            ? d.customers[d.bid]
            : null;
        return {
          duration: 1,
          date: params.get("date") || "",
          ...(a
            ? {
                name: a.name,
                email: a.email,
                phone: a.phone,
                business: a.business,
                industry: a.industry,
                location: a.location,
              }
            : {}),
        };
      });
    const draftKey =
      c && !d.guest && !path.endsWith("success")
        ? ["cs-shoot", "demo", d.bid, c.id].join(":")
        : "";
    const [draft, setDraft] = localState(() => {
      if (!draftKey) return null;
      try {
        const item = JSON.parse(sessionStorage.getItem(draftKey) || "null");
        if (
          item?.x &&
          [0, 1, 2, 3].includes(item.step) &&
          Number.isInteger(item.index)
        )
          return item;
      } catch {}
      return null;
    });
    const [saved, setSaved] = localState("");
    const initial = reference({ x, i });
    function clearDraft() {
      try {
        if (draftKey) sessionStorage.removeItem(draftKey);
      } catch {}
    }
    function resetDraft() {
      clearDraft();
      setDraft(null);
      retry.current = "";
      setSaved("");
      fail("");
      pick(initial.current.i);
      setX(initial.current.x);
      next(0);
    }
    effect(() => {
      if (
        !draftKey ||
        draft ||
        (s === 0 && x === initial.current.x && i === initial.current.i)
      )
        return;
      try {
        sessionStorage.setItem(
          draftKey,
          JSON.stringify({
            x,
            index: i,
            step: s,
            offer: bookingViews.quote(MarketViews.offers(c)[i]),
            requestId: retry.current,
          }),
        );
        setSaved("Draft saved in this tab");
      } catch {
        setSaved("Draft unavailable. Keep this page open.");
      }
    }, [draftKey, draft, s, x, i, sending]);
    effect(() => {
      if (s > 0) heading.current?.focus();
    }, [s]);
    if (path.endsWith("success")) {
      let b = d.bookings.find(
        (b) => b.id === params.get("id") && b.bid === d.bid,
      );
      if (!b)
        return el(
          "main",
          { className: "narrow stack" },
          el("h1", null, "Booking not found"),
          el(Link, { href: "/business/bookings" }, "My bookings"),
        );
      return el(
        "main",
        { className: "narrow stack center" },
        el("h2", { className: "success" }, "Booking request sent"),
        el("h3", null, b.id, " \u00B7 ", b.status),
        d.creators[b.cid].name,
        " \u00B7 ",
        b.date,
        " \u00B7 ",
        bookingViews.shootRange(b),
        " IST \u00B7",
        " ",
        dataViews.money(b.price),
        b.delivery && el("small", null, "Estimated delivery ", b.delivery),
        el(
          Link,
          { className: "btn", href: "/business/bookings?id=" + b.id },
          "View booking",
        ),
        el(Link, { href: "/creators" }, "Explore more creators"),
      );
    }
    const carry =
      "?resume=" +
      encodeURIComponent(
        "/booking/" + c.id + "?p=" + i + "&date=" + (x.date || ""),
      );
    if (d.freeze)
      return el(
        "main",
        null,
        el("h1", null, "Bookings temporarily paused"),
        el(Link, { href: "/creators" }, "Browse creators"),
      );
    let ps = MarketViews.offers(c),
      p = ps[i],
      summary = {
        ...x,
        package: p?.name || "Custom",
        price: Number(p?.price || x.budget),
        ...(p ? { delivery: bookingViews.delivery(x.date, p.days) } : {}),
        quote: bookingViews.quote(p),
      };
    if (draft)
      return el(
        "main",
        { className: "narrow" },
        el(
          "section",
          { className: "panel stack" },
          el(MarketViews.Identity, { c: c }),
          el("h2", null, "Continue your booking?"),
          el(
            "p",
            null,
            draft.x.title || "Untitled shoot",
            " \u00B7 Step ",
            draft.step + 1,
            " of 4",
          ),
          el(
            "small",
            null,
            "Saved in this tab. A draft doesn\u2019t reserve a time.",
          ),
          el(
            "button",
            {
              className: "btn",
              onClick: () => {
                const same =
                  draft.index <= ps.length &&
                  JSON.stringify(draft.offer) ===
                    JSON.stringify(bookingViews.quote(ps[draft.index]));
                pick(same ? draft.index : 0);
                setX(same ? draft.x : { ...draft.x, budget: "", reels: "" });
                retry.current = same ? draft.requestId || "" : "";
                next(same ? draft.step : 0);
                if (!same) fail("Packages changed. Please choose again.");
                setDraft(null);
              },
            },
            "Resume draft",
          ),
          el("button", { onClick: resetDraft }, "Discard draft and start over"),
        ),
      );
    async function submit(e) {
      e.preventDefault();
      if (lock.current) return;
      fail("");
      if (
        s > 0 &&
        (!MarketViews.ready(c, x.date, d, x.time, "", x.duration) ||
          bookingViews.shootTimePassed(x.date, x.time))
      ) {
        next(1);
        return fail("This time is unavailable. Choose a future hour in India.");
      }
      if (s === 2 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.email))
        return toast("Enter a valid email");
      if (s < 3) {
        if (!s)
          setX({
            ...x,
            reels: p?.reels || x.reels,
            budget: x.budget || p?.price,
          });
        next(s + 1);
        return;
      }
      if (d.customers[d.bid].status === "Suspended")
        return toast("Customer account suspended");
      d.role = "business";
      let id = "RC-" + crypto.randomUUID().slice(0, 8);
      d.bookings.unshift({
        ...summary,
        id,
        cid: c.id,
        bid: d.bid,
        status: "Pending",
        history: ["Pending"],
      });
      sessionViews.record(d, id + " · " + x.title + " pending", d.bookings[0]);
      if (!save()) {
        d.bookings.shift();
        d.events.shift();
        return;
      }
      clearDraft();
      navigate("/booking/success?id=" + id);
    }
    return el(
      "main",
      { className: "narrow" },
      el(
        "form",
        { className: "panel stack", onSubmit: submit },
        el(MarketViews.Identity, { c: c }),
        saved &&
          el(
            "div",
            { className: "row between wrapline" },
            el("small", null, saved),
            el(
              "button",
              { type: "button", disabled: sending, onClick: resetDraft },
              "Discard draft",
            ),
          ),
        el("small", null, "Booking request \u00B7 Step ", s + 1, " of 4"),
        el("progress", {
          className: "bookingProgress",
          "aria-label": "Booking progress",
          value: s + 1,
          max: 4,
        }),
        true &&
          el(
            "small",
            null,
            "Saved in this browser only. ",
            el(Link, { href: "/login" + carry }, "Sign in"),
            " or",
            " ",
            el(
              Link,
              { href: "/register/business" + carry },
              "create a business account",
            ),
            " ",
            "to manage your bookings in this browser.",
          ),
        s === 3 &&
          el(
            "p",
            null,
            "This request will appear in the ",
            d.customers[d.bid].business,
            " ",
            "business dashboard.",
            " ",
            el(Link, { href: "/login" + carry }, "Switch account"),
          ),
        el(
          "h2",
          { ref: heading, tabIndex: -1 },
          [
            "Select package",
            "Project details",
            "Contact details",
            "Review request",
          ][s],
        ),
        s === 0
          ? [...ps, null].map((p, j) =>
              el(
                "button",
                {
                  type: "button",
                  className: "panel " + (j === i ? "selected" : ""),
                  key: j,
                  "aria-pressed": i === j,
                  onClick: () => {
                    if (j !== i) {
                      setX({ ...x, budget: "", reels: "" });
                      retry.current = "";
                    }
                    pick(j);
                  },
                },
                p ? el(MarketViews.Package, { p: p }) : "Custom requirement",
              ),
            )
          : s === 3
            ? el(
                fragment,
                null,
                p &&
                  el(
                    "div",
                    { className: "panel" },
                    el(MarketViews.Package, { p: p }),
                  ),
                el(Summary, { x: summary }),
              )
            : el(Fields, {
                keys:
                  s === 1
                    ? "business industry title description reels date time location budget reference"
                    : "name email phone notes",
                x: x,
                fixedReels: !!p,
                change: (o) => {
                  fail("");
                  retry.current = "";
                  setX({ ...x, ...o });
                },
              }),
        s === 1 &&
          el(
            fragment,
            null,
            el(
              "label",
              null,
              "Shoot duration",
              el(
                "select",
                {
                  name: "duration",
                  value: x.duration,
                  onChange: (e) => {
                    retry.current = "";
                    fail("");
                    setX({ ...x, duration: Number(e.target.value) });
                  },
                },
                Array.from({ length: 8 }, (_, i) =>
                  el(
                    "option",
                    { key: i, value: i + 1 },
                    i + 1,
                    " ",
                    i ? "hours" : "hour",
                  ),
                ),
              ),
            ),
            el(
              "small",
              { "aria-live": "polite" },
              x.time &&
                (bookingViews.finish(x.time, x.duration)
                  ? bookingViews.shootRange(x) + " IST · "
                  : "Choose an earlier start to finish by midnight. "),
              "Duration does not change the package price.",
              " ",
              p &&
                "Package includes " +
                  p.reels +
                  " reel(s). Choose Custom to change quantity.",
              " ",
              x.time &&
                x.date &&
                (!MarketViews.ready(c, x.date, d, x.time, "", x.duration) ||
                bookingViews.shootTimePassed(x.date, x.time)
                  ? "Unavailable. Choose another hour."
                  : "Available"),
            ),
          ),
        problem &&
          el(
            "div",
            { role: "alert", className: "bookingError" },
            problem,
            " ",
            s === 3 &&
              el(Link, { href: "/business/bookings" }, "Check my bookings"),
          ),
        el(
          "button",
          { className: "btn", disabled: sending },
          sending ? "Sending…" : s === 3 ? "Send booking request" : "Continue",
        ),
        s > 0 &&
          el(
            "button",
            {
              type: "button",
              disabled: sending,
              onClick: () => {
                fail("");
                next(s - 1);
              },
            },
            "Back",
          ),
      ),
    );
  }
}

// Info
{
  const view = pages.Info;

  view.default = Info;

  const dataViews = pages.data;
  function Contact() {
    const { d, save } = dataViews.useDB();
    const [busy, setBusy] = localState(false);
    const [notice, setNotice] = localState("");
    return el(
      "main",
      { className: "narrow stack" },
      el("h1", null, "Contact us"),
      el(
        "p",
        null,
        "Need help with a booking? For an existing request, open Bookings and choose Report a booking issue. For other questions, leave a message for the local administrator.",
      ),
      el(
        "form",
        {
          className: "panel stack",
          onSubmit: async (e) => {
            e.preventDefault();
            if (busy) return;
            const form = e.currentTarget;
            setBusy(true);
            setNotice("");
            try {
              d.messages ??= [];
              d.messages.unshift({
                id: crypto.randomUUID(),
                created: new Date().toLocaleString(),
                ...Object.fromEntries(new FormData(form)),
              });
              if (!save()) throw Error("Could not save the message");
              form.reset();
              setNotice(
                "Message saved in the local administrator’s inbox. No email was sent.",
              );
            } catch (err) {
              setNotice(err.message);
            } finally {
              setBusy(false);
            }
          },
        },
        el(
          "label",
          null,
          "Your name",
          el("input", {
            name: "name",
            autoComplete: "name",
            required: true,
            maxLength: 100,
          }),
        ),
        el(
          "label",
          null,
          "Email",
          el("input", {
            name: "email",
            type: "email",
            autoComplete: "email",
            required: true,
            maxLength: 254,
          }),
        ),
        el(
          "label",
          null,
          "Message",
          el("textarea", {
            name: "message",
            required: true,
            maxLength: 2000,
            rows: 5,
          }),
        ),
        el(
          "small",
          null,
          "This form saves messages in this browser only. Use fictional details. Please leave out passwords and payment information.",
        ),
        el(
          "button",
          { className: "btn", disabled: busy },
          busy ? "Saving…" : "Send to administrator",
        ),
        el("p", { role: "status" }, notice),
      ),
      el(Link, { href: "/how-it-works" }, "Read frequently asked questions"),
    );
  }
  function Info({ page }) {
    if (page === "contact") return el(Contact, null);
    if (page === "about")
      return el(
        "main",
        { className: "narrow stack" },
        el("h1", null, "About Creater Sampark"),
        el(
          "p",
          null,
          "Creater Sampark helps businesses find local video creators. A caf\u00E9 in Pune can watch food reels, compare packages and request a shoot without leaving the site.",
        ),
        el(
          "section",
          { className: "panel stack" },
          el("h2", null, "Hiring a creator?"),
          el(
            "p",
            null,
            "Search by city and category. Check how many reels, revisions and delivery days each package includes before you book.",
          ),
          el(Link, { href: "/creators" }, "Find creators"),
        ),
        el(
          "section",
          { className: "panel stack" },
          el("h2", null, "Making reels?"),
          el(
            "p",
            null,
            "Show your work, set your prices and choose which shoots fit your calendar. Your profile becomes searchable after approval in this browser.",
          ),
          el(Link, { href: "/register/creator" }, "Create a profile"),
        ),
        el(
          "small",
          null,
          "This local marketplace includes fictional profiles, reviews and sample footage. Sign in to access registered accounts and bookings in this browser.",
        ),
        el(Link, { href: "/contact" }, "Contact us"),
      );
    if (page === "privacy")
      return el(
        "main",
        { className: "narrow stack" },
        el("h1", null, "Privacy in this local preview"),
        el("h3", null, "Browser demo"),
        el(
          "p",
          null,
          "Demo accounts, preferences, requests and uploads stay in this browser. Reset demo data in dashboard settings to clear saved profiles, messages, uploads and bookings. Use fictional details only.",
        ),
        el("h3", null, "Booking drafts"),
        el(
          "p",
          null,
          "This tab saves unfinished requests, including contact details. Return to the same creator\u2019s booking form to resume or discard a draft. Submitting the request clears it. On a shared device, discard your draft before leaving.",
        ),
        el(
          "p",
          null,
          "No emails or payments are sent. Anyone using this browser can access demo data.",
        ),
        el(Link, { href: "/contact" }, "Contact the administrator"),
      );
    return el(
      "main",
      { className: "narrow stack" },
      el("h1", null, "Using the local preview"),
      el(
        "p",
        null,
        "Use fictional information and only upload media you have permission to share. Requests simulate real projects. Prices are estimates in Indian rupees. No money is collected or refunded here.",
      ),
      el("h3", null, "Bookings and changes"),
      el(
        "p",
        null,
        "A request is pending until accepted. Acceptance reserves the selected shoot duration in India Standard Time. Businesses can cancel or reschedule pending and accepted shoots before work starts. Changing an accepted time releases the old slot and requires fresh approval.",
      ),
      el(Link, { href: "/privacy" }, "Read about data storage"),
    );
  }
}
