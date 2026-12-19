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

  $("shot").src = step.image;
  const hotspot = $("hotspot");
  hotspot.style.left = step.x + "%";
  hotspot.style.top = step.y + "%";

  const tip = $("tooltip");
  tip.textContent = step.caption || "";
  tip.classList.toggle("hidden", !step.caption);
  // Put the tooltip on whichever side of the hotspot has more room.
  tip.style.left = step.x > 60 ? "" : `calc(${step.x}% - 14px)`;
  tip.style.right = step.x > 60 ? `calc(${100 - step.x}% - 14px)` : "";
  tip.style.top = step.y < 50 ? `calc(${step.y}% + 24px)` : "";
  tip.style.bottom = step.y < 50 ? "" : `calc(${100 - step.y}% + 24px)`;

  $("counter").textContent = `Step ${index + 1} of ${demo.steps.length}`;
  $("prev").disabled = index === 0;
  $("next").textContent = index === demo.steps.length - 1 ? "Restart ↺" : "Next →";

  $("frame").classList.toggle("editing", editing);
  $("steps").classList.toggle("hidden", !editing);
  $("mode").textContent = editing ? "Preview" : "Edit";
  if (editing) renderSteps();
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

// In edit mode, clicking the screenshot moves the hotspot.
$("frame").addEventListener("click", (e) => {
  if (!app.editing) return;
  const rect = $("shot").getBoundingClientRect();
  const step = app.demo.steps[app.index];
  step.x = ((e.clientX - rect.left) / rect.width) * 100;
  step.y = ((e.clientY - rect.top) / rect.height) * 100;
  render();
});

$("mode").addEventListener("click", () => {
  app.editing = !app.editing;
  render();
});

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
${document.querySelector("body").innerHTML.replace(/<script[\s\S]*?<\/script>/g, "")}
<script>window.SAMPLE_DEMO=null;window.EMBEDDED_DEMO=${data};<\/script><script>${js}<\/script></body></html>`;
  const blob = new Blob([html], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (app.demo.title || "demo").replace(/[^\w\- ]+/g, "").trim() + ".html";
  a.click();
  URL.revokeObjectURL(a.href);
});

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// A shared HTML export carries its demo inline and opens straight into the player.
if (window.EMBEDDED_DEMO) loadDemo(window.EMBEDDED_DEMO);
