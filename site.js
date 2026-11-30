/* global fetch */

const APP_DATA_URL = "/appstore-assets/apps.json";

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

function createScreenshotStrip(appName, screenshots) {
  if (!Array.isArray(screenshots) || screenshots.length === 0) return null;

  const strip = el("div", { class: "shots", role: "group", "aria-label": `${appName} screenshots` });
  screenshots.slice(0, 6).forEach((shot, idx) => {
    const alt = `${appName} screenshot ${idx + 1} of ${Math.min(6, screenshots.length)}`;
    const picture = el("picture", {}, [
      el("source", { type: "image/webp", srcset: `${shot.webp360} 360w, ${shot.webp720} 720w`, sizes: "180px" }),
      el("img", {
        src: shot.jpg360,
        srcset: `${shot.jpg360} 360w, ${shot.jpg720} 720w`,
        sizes: "180px",
        alt,
        loading: "lazy",
        decoding: "async",
        width: "360",
        height: "780",
      }),
    ]);
    strip.appendChild(picture);
  });
  return strip;
}

function createLiveAppCard(app) {
  const card = el("article", {
    class: "card appstore-card accent",
    style: `--acc:${app.accent};--acc2:${app.accent2};--onacc:${app.onAccent || "#111"}`,
    role: "listitem",
  });

  const header = el("div", { class: "card-inner" }, [
    el("div", { class: "app-head" }, [
      el("div", { class: "app-title" }, [
        el("img", { class: "app-icon", src: app.icon, alt: `${app.name} app icon`, width: "52", height: "52", loading: "lazy", decoding: "async" }),
        el("div", {}, [
          el("h3", { text: app.name }),
          el("p", { text: app.description || "" }),
        ]),
      ]),
      el("span", { class: "tag live", text: "Live" }),
    ]),
    el("div", { class: "card-actions" }, [
      el("a", { class: "btn primary-acc", href: app.trackViewUrl, rel: "noopener", target: "_blank", text: "View on App Store" }),
      app.website ? el("a", { class: "btn", href: app.website, rel: "noopener", target: "_blank", text: "Website" }) : null,
    ]),
  ]);

  card.appendChild(header);
  const strip = createScreenshotStrip(app.name, app.screenshots);
  if (strip) card.appendChild(strip);
  return card;
}

function createMiniMoreCard(app) {
  const card = el("article", {
    class: "card mini accent",
    style: `--acc:${app.accent};--acc2:${app.accent2};--onacc:${app.onAccent || "#111"}`,
    role: "listitem",
  });

  const inner = el("div", { class: "card-inner" }, [
    el("img", { class: "app-icon", src: app.icon, alt: `${app.name} app icon`, width: "46", height: "46", loading: "lazy", decoding: "async" }),
    el("div", {}, [
      el("h3", { text: app.name }),
      el("p", { class: "subtle", text: app.description || "" }),
      el("div", { class: "card-actions" }, [
        el("a", { class: "btn primary-acc", href: app.trackViewUrl, rel: "noopener", target: "_blank", text: "App Store" }),
        app.website ? el("a", { class: "btn", href: app.website, rel: "noopener", target: "_blank", text: "Website" }) : null,
      ]),
    ]),
  ]);

  card.appendChild(inner);
  return card;
}

async function init() {
  const liveRoot = document.getElementById("live-apps");
  const moreRoot = document.getElementById("more-apps");
  if (!liveRoot || !moreRoot) return;

  try {
    const resp = await fetch(APP_DATA_URL, { cache: "force-cache" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const apps = Array.isArray(data.apps) ? data.apps : [];

    // Live on App Store: all apps in data (these are all live)
    apps.forEach((app) => {
      liveRoot.appendChild(createLiveAppCard(app));
    });

    // More from: non-featured apps only
    apps
      .filter((a) => !a.featured)
      .forEach((app) => {
        moreRoot.appendChild(createMiniMoreCard(app));
      });
  } catch (e) {
    liveRoot.appendChild(
      el("article", { class: "card appstore-card", role: "listitem" }, [
        el("div", { class: "card-inner" }, [
          el("h3", { text: "Apps" }),
          el("p", { class: "subtle", text: "The App Store gallery couldn’t load right now." }),
        ]),
      ])
    );
  }
}

init();

