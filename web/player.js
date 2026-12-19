// Demo Studio: plays and edits demos exported by the extension.
// No build step and no dependencies: open index.html in a browser.

const $ = (id) => document.getElementById(id);

const app = {
  demo: null,
  index: 0,
  editing: false,
};

// ---------- loading ----------

function loadDemo(demo) {
  if (!demo || !Array.isArray(demo.steps) || demo.steps.length === 0) {
    alert("That file has no steps.");
    return;
  }
  app.demo = demo;
  app.index = 0;
  $("demo-title").textContent = demo.title || "Untitled demo";
  $("empty").classList.add("hidden");
  $("frame").classList.remove("hidden");
  $("controls").classList.remove("hidden");
  $("mode").disabled = false;
  $("export-html").disabled = false;
  render();
}

$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    loadDemo(JSON.parse(await file.text()));
  } catch {
    alert("Could not read that file as a demo.");
  }
});

$("load-sample").addEventListener("click", () => loadDemo(structuredClone(window.SAMPLE_DEMO)));

// ---------- rendering ----------

function render() {
  const { demo, index, editing } = app;
  const step = demo.steps[index];

  const tip = $("tooltip");
  tip.textContent = step.caption || "";

  if (step.snapshot?.html) showPage(step);
  else showImage(step);

  $("counter").textContent = `Step ${index + 1} of ${demo.steps.length}`;
  $("prev").disabled = index === 0;
  $("next").textContent = index === demo.steps.length - 1 ? "Restart ↺" : "Next →";

  $("frame").classList.toggle("editing", editing);
  $("steps").classList.toggle("hidden", !editing);
  $("mode").textContent = editing ? "Preview" : "Edit";
  if (editing) renderSteps();
}

// Places the hotspot and tooltip at (px, py), in pixels inside a frame of size fw × fh.
function placeMarker(px, py, fw, fh, visible = true) {
  const hotspot = $("hotspot");
  const tip = $("tooltip");
  const caption = app.demo.steps[app.index].caption;
  hotspot.classList.toggle("hidden", !visible);
  tip.classList.toggle("hidden", !visible || !caption);
  if (!visible) return;

  hotspot.style.left = px + "px";
  hotspot.style.top = py + "px";
  // Put the tooltip on whichever side of the hotspot has more room.
  const right = px > fw * 0.6;
  const below = py < fh * 0.5;
  tip.style.left = right ? "" : px - 14 + "px";
  tip.style.right = right ? fw - px - 14 + "px" : "";
  tip.style.top = below ? py + 24 + "px" : "";
  tip.style.bottom = below ? "" : fh - py + 24 + "px";
}

// ----- screenshot steps -----

function showImage(step) {
  const img = $("shot");
  const page = $("page");
  page.classList.add("hidden");
  page.removeAttribute("srcdoc");
  page.dataset.stepId = "";
  img.classList.remove("hidden");
  const frame = $("frame");
  frame.style.width = frame.style.height = "";

  const place = () => placeMarker((step.x / 100) * img.clientWidth, (step.y / 100) * img.clientHeight, img.clientWidth, img.clientHeight);
  if (img.getAttribute("src") !== step.image) {
    img.onload = place;
    img.src = step.image;
  }
  if (img.complete) place();
}

// ----- HTML-clone (full page) steps -----

const TARGET_ATTR = "data-demo-target";

// Fits the recorded viewport into the stage, scaled down if needed.
function pageScale(snap) {
  const stage = $("stage");
  const availW = stage.clientWidth - 48;
  const availH = window.innerHeight - 170;
  return Math.min(1, availW / snap.viewport.width, availH / snap.viewport.height);
}

function showPage(step) {
  const snap = step.snapshot;
  const img = $("shot");
  const page = $("page");
  const frame = $("frame");
  img.classList.add("hidden");
  page.classList.remove("hidden");

  const scale = pageScale(snap);
  page.style.width = snap.viewport.width + "px";
  page.style.height = snap.viewport.height + "px";
  page.style.transform = `scale(${scale})`;
  frame.style.width = snap.viewport.width * scale + "px";
  frame.style.height = snap.viewport.height * scale + "px";
  page.dataset.scale = scale;

  if (page.dataset.stepId === step.id) {
    positionPageMarker();
    return;
  }
  page.dataset.stepId = step.id;
  placeMarker(0, 0, 0, 0, false);
  page.onload = () => setupPage(step);
  page.srcdoc = snap.html;
}

function setupPage(step) {
  const page = $("page");
  const doc = page.contentDocument;
  const win = page.contentWindow;
  if (!doc) return;

  // Restore scroll positions: inner scrolling elements, then the page itself.
  doc.querySelectorAll("[data-demo-scroll]").forEach((el) => {
    const [x, y] = el.getAttribute("data-demo-scroll").split(",").map(Number);
    el.scrollLeft = x;
    el.scrollTop = y;
  });
  win.scrollTo(step.snapshot.scroll.x, step.snapshot.scroll.y);

  // If the clicked element ended up off screen (fonts or layout differ slightly), bring it into view.
  const target = doc.querySelector(`[${TARGET_ATTR}]`);
  if (target) {
    const r = target.getBoundingClientRect();
    if (r.bottom < 0 || r.top > win.innerHeight || r.right < 0 || r.left > win.innerWidth) {
      target.scrollIntoView({ block: "center", inline: "center" });
    }
  }

  win.addEventListener("scroll", positionPageMarker, { passive: true });
  doc.addEventListener("scroll", positionPageMarker, { passive: true, capture: true });

  // Clicks inside the page: never follow links or submit forms.
  doc.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (app.editing) return retarget(step, e.target);
      if (e.target.closest(`[${TARGET_ATTR}]`)) go(app.index + 1);
    },
    true
  );
  doc.addEventListener("submit", (e) => e.preventDefault(), true);

  positionPageMarker();
}

// Points the hotspot at the marked element, following it as the viewer scrolls.
function positionPageMarker() {
  const page = $("page");
  const doc = page.contentDocument;
  const step = app.demo.steps[app.index];
  if (!doc || !step.snapshot) return;
  const scale = Number(page.dataset.scale) || 1;
  const vw = step.snapshot.viewport.width;
  const vh = step.snapshot.viewport.height;

  let x, y;
  const target = doc.querySelector(`[${TARGET_ATTR}]`);
  if (target) {
    const r = target.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  } else {
    // No marked element: fall back to the recorded click point, adjusted for scrolling.
    const win = page.contentWindow;
    x = (step.x / 100) * vw - (win.scrollX - step.snapshot.scroll.x);
    y = (step.y / 100) * vh - (win.scrollY - step.snapshot.scroll.y);
  }
  const visible = x >= 0 && y >= 0 && x <= vw && y <= vh;
  placeMarker(x * scale, y * scale, vw * scale, vh * scale, visible);
}

// Edit mode: clicking an element in the page makes it the step's target.
function retarget(step, el) {
  const doc = $("page").contentDocument;
  const target =
    el.closest("a, button, input, select, textarea, label, [role=button], [onclick]") || el;
  doc.querySelectorAll(`[${TARGET_ATTR}]`).forEach((n) => n.removeAttribute(TARGET_ATTR));
  target.setAttribute(TARGET_ATTR, "");
  step.snapshot.html = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
  positionPageMarker();
}

function renderSteps() {
  const list = $("steps");
  list.innerHTML = "";
  app.demo.steps.forEach((step, i) => {
    const card = document.createElement("div");
    card.className = "step" + (i === app.index ? " active" : "");
    card.innerHTML = `
      <img alt="">
      <textarea rows="2" placeholder="Caption"></textarea>
      <div class="row">
        <button class="btn" data-act="up" title="Move up">↑</button>
        <button class="btn" data-act="down" title="Move down">↓</button>
        <button class="btn" data-act="delete" title="Delete">Delete</button>
      </div>`;
    card.querySelector("img").src = step.image;
    const textarea = card.querySelector("textarea");
    textarea.value = step.caption || "";
    textarea.addEventListener("input", () => {
      step.caption = textarea.value;
      if (i === app.index) {
        $("tooltip").textContent = step.caption;
        $("tooltip").classList.toggle("hidden", !step.caption);
      }
    });
    card.addEventListener("click", (e) => {
      const act = e.target.dataset?.act;
      if (act) return stepAction(act, i);
      if (e.target !== textarea) go(i);
    });
    list.appendChild(card);
  });
}

function stepAction(act, i) {
  const steps = app.demo.steps;
  if (act === "delete") {
    if (steps.length === 1) return alert("A demo needs at least one step.");
    steps.splice(i, 1);
    app.index = Math.min(app.index, steps.length - 1);
  } else {
    const j = act === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= steps.length) return;
    [steps[i], steps[j]] = [steps[j], steps[i]];
    app.index = j;
  }
  render();
}

// ---------- navigation ----------

function go(i) {
  const n = app.demo.steps.length;
  app.index = ((i % n) + n) % n;
  render();
}

$("hotspot").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!app.editing) go(app.index + 1);
});
$("next").addEventListener("click", () => go(app.index + 1));
$("prev").addEventListener("click", () => go(app.index - 1));
document.addEventListener("keydown", (e) => {
  if (!app.demo || e.target.tagName === "TEXTAREA") return;
  if (e.key === "ArrowRight") go(app.index + 1);
  if (e.key === "ArrowLeft") go(app.index - 1);
});

// In edit mode, clicking a screenshot moves the hotspot. (HTML steps are retargeted inside the page.)
$("frame").addEventListener("click", (e) => {
  const step = app.demo.steps[app.index];
  if (!app.editing || step.snapshot?.html) return;
  const rect = $("shot").getBoundingClientRect();
  step.x = ((e.clientX - rect.left) / rect.width) * 100;
  step.y = ((e.clientY - rect.top) / rect.height) * 100;
  render();
});

$("mode").addEventListener("click", () => {
  app.editing = !app.editing;
  render();
});

window.addEventListener("resize", () => app.demo && render());

// ---------- export ----------

// Builds one self-contained HTML file (player + demo data) you can host anywhere.
$("export-html").addEventListener("click", async () => {
  const [css, js] = await Promise.all([
    fetch("styles.css").then((r) => r.text()).catch(() => ""),
    fetch("player.js").then((r) => r.text()).catch(() => ""),
  ]);
  if (!css || !js) {
    alert("Export needs the page served over http (e.g. `npx serve web`), not opened as a file.");
    return;
  }
  const data = JSON.stringify(app.demo).replace(/</g, "\\u003c");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(app.demo.title || "Demo")}</title><style>${css} header{display:none}</style></head><body>
${cleanBody()}
<script>window.SAMPLE_DEMO=null;window.EMBEDDED_DEMO=${data};<\/script><script>${js}<\/script></body></html>`;
  const blob = new Blob([html], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (app.demo.title || "demo").replace(/[^\w\- ]+/g, "").trim() + ".html";
  a.click();
  URL.revokeObjectURL(a.href);
});

// The page's own markup, minus scripts and the currently loaded step (the player reloads it).
function cleanBody() {
  const body = document.body.cloneNode(true);
  body.querySelectorAll("script").forEach((el) => el.remove());
  body.querySelector("#page")?.removeAttribute("srcdoc");
  body.querySelector("#page")?.removeAttribute("data-step-id");
  body.querySelector("#shot")?.removeAttribute("src");
  body.querySelector("#steps").innerHTML = "";
  return body.innerHTML;
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// A shared HTML export carries its demo inline and opens straight into the player.
if (window.EMBEDDED_DEMO) loadDemo(window.EMBEDDED_DEMO);
