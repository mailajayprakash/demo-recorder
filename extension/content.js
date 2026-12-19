// Content script: on every click while recording, reports the click and (in HTML mode)
// a self-contained snapshot of the whole page, taken before the page reacts to the click.

let recording = false;
let mode = "html";

function applyFlags(flags) {
  recording = !!flags?.recording;
  mode = flags?.mode || "html";
}
chrome.storage.local.get("flags").then(({ flags }) => applyFlags(flags));
chrome.storage.onChanged.addListener((changes) => {
  if (changes.flags) applyFlags(changes.flags.newValue);
});

function describe(el) {
  if (!el) return "";
  const text =
    el.getAttribute?.("aria-label") ||
    el.innerText ||
    el.value ||
    el.getAttribute?.("title") ||
    el.getAttribute?.("placeholder") ||
    "";
  return text.trim().replace(/\s+/g, " ").slice(0, 60);
}

document.addEventListener(
  "click",
  (event) => {
    if (!recording) return;
    const target =
      event.target.closest?.("a, button, input, select, textarea, label, [role=button], [onclick]") || event.target;

    let snapshot = null;
    if (mode === "html") {
      try {
        snapshot = snapshotPage(target);
      } catch (err) {
        console.warn("[Demo Recorder] HTML snapshot failed, falling back to screenshot only", err);
      }
    }

    chrome.runtime.sendMessage({
      type: "CLICK",
      x: (event.clientX / window.innerWidth) * 100,
      y: (event.clientY / window.innerHeight) * 100,
      label: describe(target),
      snapshot,
    });
  },
  true // capture phase, so we see the click before the page handles it
);

// ---------- HTML clone ----------

const TARGET_ATTR = "data-demo-target";

function absolutize(url, base) {
  try {
    return new URL(url, base).href;
  } catch {
    return url;
  }
}

// Rewrites url(...) references in CSS text so they resolve against the stylesheet's own URL.
function absolutizeCss(css, base) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) =>
    /^(data:|blob:|#)/.test(u) ? m : `url("${absolutize(u, base)}")`
  );
}

function sheetText(sheet) {
  const rules = sheet.cssRules; // throws for cross-origin sheets
  let css = "";
  for (const rule of rules) css += rule.cssText + "\n";
  return absolutizeCss(css, sheet.href || location.href);
}

/**
 * Returns a self-contained HTML snapshot of the current page:
 * - full page (not just the viewport), with styles inlined where readable
 * - scripts removed, form values and canvas contents preserved
 * - the clicked element marked with data-demo-target so the player can point at it
 */
function snapshotPage(target) {
  const root = document.documentElement;
  const clone = root.cloneNode(true);

  // Original and clone have identical structure, so the Nth element maps to the Nth element.
  const origAll = [root, ...root.getElementsByTagName("*")];
  const cloneAll = [clone, ...clone.getElementsByTagName("*")];
  const toClone = (el) => cloneAll[origAll.indexOf(el)];

  // Mark the clicked element.
  toClone(target)?.setAttribute(TARGET_ATTR, "");

  // Inline stylesheets (CSSOM, so styles injected by JS frameworks are kept too).
  for (const sheet of document.styleSheets) {
    const owner = sheet.ownerNode && toClone(sheet.ownerNode);
    if (!owner) continue;
    try {
      const style = document.createElement("style");
      if (sheet.media?.mediaText) style.media = sheet.media.mediaText;
      style.textContent = sheetText(sheet);
      owner.replaceWith(style);
    } catch {
      // Cross-origin stylesheet: keep the <link>, pointing at an absolute URL.
      if (owner.tagName === "LINK") owner.setAttribute("href", sheet.href);
    }
  }
  // Constructed stylesheets (used by some frameworks) have no element in the DOM.
  for (const sheet of document.adoptedStyleSheets || []) {
    try {
      const style = document.createElement("style");
      style.textContent = sheetText(sheet);
      clone.querySelector("head")?.appendChild(style);
    } catch {}
  }

  // Preserve live state that cloneNode doesn't copy.
  origAll.forEach((el, i) => {
    const c = cloneAll[i];
    if (!c) return;
    switch (el.tagName) {
      case "INPUT":
        if (el.type === "checkbox" || el.type === "radio") c.toggleAttribute("checked", el.checked);
        else if (el.type === "password") c.setAttribute("value", "•".repeat(el.value.length));
        else if (el.type !== "file") c.setAttribute("value", el.value);
        break;
      case "TEXTAREA":
        c.textContent = el.value;
        break;
      case "SELECT":
        [...c.options].forEach((o, j) => o.toggleAttribute("selected", el.options[j]?.selected));
        break;
      case "IMG":
        if (el.currentSrc) {
          c.setAttribute("src", el.currentSrc);
          c.removeAttribute("srcset");
          c.removeAttribute("loading");
        }
        break;
      case "CANVAS":
        try {
          const img = document.createElement("img");
          img.src = el.toDataURL();
          img.setAttribute("style", el.getAttribute("style") || "");
          img.className = el.className;
          img.width = el.width;
          img.height = el.height;
          c.replaceWith(img);
        } catch {} // tainted canvas: leave it blank
        break;
    }
    // Keep elements' own scroll positions (e.g. scrolled sidebars).
    if (el.scrollTop || el.scrollLeft) {
      c.setAttribute("data-demo-scroll", `${el.scrollLeft},${el.scrollTop}`);
    }
  });

  // Remove anything that could run code or pull the page elsewhere.
  clone
    .querySelectorAll('script, noscript, base, meta[http-equiv], link[rel="preload"], link[rel="modulepreload"], link[rel="prefetch"]')
    .forEach((el) => el.remove());
  for (const el of clone.getElementsByTagName("*")) {
    for (const attr of [...el.attributes]) {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
    }
  }

  // Resolve every remaining relative URL against the original page.
  const head = clone.querySelector("head") || clone.insertBefore(document.createElement("head"), clone.firstChild);
  const base = document.createElement("base");
  base.href = location.href;
  head.insertBefore(base, head.firstChild);

  return {
    html: "<!DOCTYPE html>\n" + clone.outerHTML,
    url: location.href,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    scroll: { x: window.scrollX, y: window.scrollY },
  };
}
