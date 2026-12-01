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
    primaryLabel: "Website",
    href: "/volliq/",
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
    primaryLabel: "Website",
    href: "/honeydinner/",
    supportHref: "/honeydinner/support/",
    privacyHref: "/honeydinner/privacy/",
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
    primaryLabel: "Website",
    href: "/inspo/",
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
    primaryLabel: "Website",
    href: "https://pepyeah.com",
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
    primaryLabel: "Website",
    href: "https://cousinsai.com",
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
    primaryLabel: "Website",
    href: "https://coffeesnob.com",
  },
  {
    key: "spotter",
    name: "SPOTTER",
    desc: "Find someone to spot you at the gym, right now.",
    live: false,
    icon: "/spotter/brand/spotter-icon-1024.png",
    iconAlt: "Spotter app icon",
    mono: "Sp",
    appAccent: "#FFD426",
    primaryLabel: "Website",
    href: "/spotter/",
    supportHref: "/spotter/support/",
    privacyHref: "/spotter/privacy/",
  },
  {
    key: "medsai",
    name: "Meds AI: Medication Tracker",
    desc: "A modern, calm companion for your medications.",
    live: false,
    icon: "/img/meds-ai-icon-1024.png",
    iconAlt: "Meds AI app icon",
    mono: "Md",
    appAccent: "#006CFF",
    primaryLabel: "Website",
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
    ? el("img", { src: app.icon, alt: app.iconAlt || "", class: "app-icon", loading: "lazy", decoding: "async" })
    : el("div", { class: "app-fallback", "aria-hidden": "true", text: app.mono || "" });

  const primaryLinkAttrs = {
    href: app.href,
    class: "app-primary",
    text: app.primaryLabel || "Website",
  };
  if (isExternal(app.href)) {
    primaryLinkAttrs.target = "_blank";
    primaryLinkAttrs.rel = "noopener";
  }

  const links = el("div", { class: "app-links" }, [
    el("a", primaryLinkAttrs, [
      el(
        "svg",
        { "aria-hidden": "true", width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", "stroke-width": "1.6" },
        [el("path", { d: "M3 9l6-6M4 3h5v5" })]
      ),
    ]),
    app.supportHref ? el("a", { href: app.supportHref, class: "app-secondary", text: "Support" }) : null,
    app.privacyHref ? el("a", { href: app.privacyHref, class: "app-secondary", text: "Privacy" }) : null,
  ]);

  const article = el("article", { class: "card app-card", style: `--app-accent:${app.appAccent || "#EEECE8"}` }, [
    el("div", { class: "app-top" }, [iconNode, el("span", { class: statusClass, text: status })]),
    el("div", { class: "app-mid" }, [el("h3", { text: app.name }), el("p", { text: app.desc })]),
    links,
  ]);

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

