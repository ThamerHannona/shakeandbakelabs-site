const APPS = [
  {
    key: "volliq",
    name: "VOLLIQ",
    desc: "An AI volleyball coach for young athletes just starting out.",
    live: true,
    icon: "/appstore-assets/volliq/icon-256.png",
    iconAlt: "VOLLIQ app icon",
    mono: "Vq",
    appAccent: "#E0368F",
    cardBg: "#FFF7FB",
    cardFg: "#0A0A0A",
    cardMuted: "#5E5B55",
    icingFg: "#FFFFFF",
    href: "/volliq/",
    appStoreHref: "https://apps.apple.com/us/app/volliq/id6821212934",
    supportHref: "/volliq/support.html",
    privacyHref: "/volliq/privacy.html",
  },
  {
    key: "honey",
    name: "Honey, Dinner?",
    desc: "Plan dinner together and import recipes straight from social.",
    live: true,
    icon: "/appstore-assets/honey-dinner/icon-256.png",
    iconAlt: "Honey, Dinner? app icon",
    mono: "Hd",
    appAccent: "#1AAE37",
    // Match the app's own page background (style.css --honey-bg)
    cardBg: "#F4EDE0",
    cardFg: "#14110D",
    cardMuted: "#4A3F32",
    icingFg: "#FFFFFF",
    href: "/honeydinner/",
    appStoreHref: "https://apps.apple.com/us/app/honey-dinner/id6833699460",
    supportHref: "/honeydinner/support/",
    privacyHref: "/honeydinner/privacy/",
    termsHref: "/honeydinner/terms/",
  },
  {
    key: "inspo",
    name: "INSPO Daily",
    desc: "Short phrases, home-screen widgets and gentle reminders.",
    live: true,
    icon: "/appstore-assets/inspo-daily/icon-256.png",
    iconAlt: "INSPO Daily app icon",
    mono: "In",
    appAccent: "#D4AF37",
    cardBg: "#FFFBF1",
    cardFg: "#0A0A0A",
    cardMuted: "#5E5B55",
    icingFg: "#0A0A0A",
    href: "/inspo/",
    appStoreHref: "https://apps.apple.com/us/app/inspo-daily/id6826293552",
    supportHref: "/inspo/support.html",
    privacyHref: "/inspo/privacy.html",
  },
  {
    key: "pepyeah",
    name: "PEP YEAH",
    desc: "Track your peptide and GLP-1 routine without the spreadsheet.",
    live: true,
    icon: "/appstore-assets/pep-yeah/icon-256.png",
    iconAlt: "PEP YEAH app icon",
    mono: "Py",
    appAccent: "#53F200",
    cardBg: "#F7FFF2",
    cardFg: "#0A0A0A",
    cardMuted: "#5E5B55",
    icingFg: "#0A0A0A",
    href: "https://pepyeah.com",
    appStoreHref: "https://apps.apple.com/us/app/pep-yeah/id6771521607",
  },
  {
    key: "cousins",
    name: "COUSINS",
    desc: "Never forget a birthday — or what you gave last year.",
    live: true,
    icon: "/appstore-assets/cousins-birthdays-gifts/icon-256.png",
    iconAlt: "COUSINS app icon",
    mono: "Co",
    appAccent: "#108040",
    cardBg: "#F2FFF8",
    cardFg: "#0A0A0A",
    cardMuted: "#5E5B55",
    icingFg: "#FFFFFF",
    href: "https://cousinsai.com",
    appStoreHref: "https://apps.apple.com/us/app/cousins-birthdays-gifts/id6773212380",
  },
  {
    key: "coffeesnob",
    name: "CoffeeSNOB",
    desc: "Your coffee list, with tasting notes and honest ratings.",
    live: true,
    icon: "/appstore-assets/coffeesnob-list/icon-256.png",
    iconAlt: "CoffeeSNOB app icon",
    mono: "Cs",
    appAccent: "#FE4F17",
    cardBg: "#FFF6F2",
    cardFg: "#0A0A0A",
    cardMuted: "#5E5B55",
    icingFg: "#FFFFFF",
    href: "https://coffeesnob.net",
    appStoreHref: "https://apps.apple.com/us/app/coffeesnob-list/id6782519300",
  },
  {
    key: "spotter",
    name: "SPOTTER",
    desc: "Find someone to spot you at the gym, right now.",
    live: false,
    icon: "/spotter/brand/spotter-icon-256.png",
    iconAlt: "Spotter app icon",
    mono: "Sp",
    appAccent: "#FFD426",
    cardBg: "#0A0A0A",
    cardFg: "#FFFFFF",
    cardMuted: "#8C8C8C",
    icingFg: "#0A0A0A",
    href: "/spotter/",
    supportHref: "/spotter/support/",
    privacyHref: "/spotter/privacy/",
  },
  {
    key: "medsai",
    name: "Meds AI: Medication Tracker",
    desc: "A modern, calm companion for your medications.",
    live: false,
    icon: "/img/meds-ai-icon-256.png",
    iconAlt: "Meds AI app icon",
    mono: "Md",
    appAccent: "#006CFF",
    cardBg: "#006CFF",
    cardFg: "#FFFFFF",
    cardMuted: "rgba(255,255,255,.78)",
    icingFg: "#0A0A0A",
    href: "https://mymeds.site",
  },
];

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function isExternal(href) {
  return /^https?:\/\//i.test(href);
}

function cardForApp(app) {
  const status = app.live ? "Live" : "Coming soon";
  const statusClass = app.live ? "status live" : "status soon";

  const iconNode = app.icon
    ? el("img", { src: app.icon, alt: app.iconAlt || "", class: "app-icon", loading: "eager", decoding: "async", fetchpriority: "high" })
    : el("div", { class: "app-fallback", "aria-hidden": "true", text: app.mono || "" });

  const actions = el("div", { class: "app-actions", role: "group", "aria-label": `${app.name} actions` }, []);

  // Primary: internal apps open their subpage; external apps open their website.
  const primary = el(
    "a",
    {
      href: app.href,
      class: "btn btn-primary",
      text: isExternal(app.href) ? "Website" : "Open",
      ...(isExternal(app.href) ? { target: "_blank", rel: "noopener" } : {}),
    },
    []
  );
  actions.appendChild(primary);

  // App Store: only for live apps. Spotter + Meds AI are coming soon.
  if (app.live && app.appStoreHref) {
    actions.appendChild(
      el("a", { href: app.appStoreHref, class: "btn btn-appstore", text: "App Store", target: "_blank", rel: "noopener" })
    );
  } else {
    actions.appendChild(el("span", { class: "btn btn-badge", text: "Coming soon" }));
  }

  if (app.supportHref) actions.appendChild(el("a", { href: app.supportHref, class: "btn btn-ghost", text: "Support" }));
  if (app.privacyHref) actions.appendChild(el("a", { href: app.privacyHref, class: "btn btn-ghost", text: "Privacy" }));
  if (app.termsHref) actions.appendChild(el("a", { href: app.termsHref, class: "btn btn-ghost", text: "Terms" }));

  const icing = el("div", { class: "icing" }, [
    el("div", { class: "app-top" }, [iconNode, el("span", { class: statusClass, text: status })]),
    el("h3", { class: "app-name", text: app.name }),
  ]);

  const liner = el("div", { class: "liner" }, [
    el("p", { class: "app-desc", text: app.desc }),
    actions,
  ]);

  const article = el(
    "article",
    {
      class: "cupcake",
      style: [
        `--app-accent:${app.appAccent || "#EEECE8"}`,
        `--app-bg:${app.cardBg || "#FFFFFF"}`,
        `--app-fg:${app.cardFg || "#0A0A0A"}`,
        `--app-muted:${app.cardMuted || "#5E5B55"}`,
        `--icing-fg:${app.icingFg || app.cardFg || "#0A0A0A"}`,
        `--frost:${app.key === "medsai" ? "#E6F0FF" : app.appAccent || "#EEECE8"}`,
        `--card-tint:${app.cardBg || "#FFFFFF"}`,
      ].join(";"),
    },
    [icing, liner]
  );

  article.dataset.live = app.live ? "true" : "false";
  article.dataset.soon = app.live ? "false" : "true";
  return article;
}

function render(filter) {
  const grid = document.getElementById("apps-grid");
  if (!grid) return;

  grid.innerHTML = "";
  const shown = APPS.filter((a) => {
    if (filter === "all") return true;
    if (filter === "live") return a.live;
    return !a.live;
  });
  shown.forEach((a) => grid.appendChild(cardForApp(a)));
}

function initFilters() {
  const chips = Array.from(document.querySelectorAll("button.chip[data-filter]"));
  if (chips.length === 0) return;

  function setPressed(active) {
    chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.filter === active ? "true" : "false"));
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const f = chip.dataset.filter || "all";
      setPressed(f);
      render(f);
    });
  });

  setPressed("all");
  render("all");
}

initFilters();

