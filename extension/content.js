// Content script: listens for clicks and reports them to the background worker.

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
    const target = event.target.closest?.("a, button, input, select, textarea, [role=button], [onclick]") || event.target;
    chrome.runtime.sendMessage({
      type: "CLICK",
      x: (event.clientX / window.innerWidth) * 100,
      y: (event.clientY / window.innerHeight) * 100,
      label: describe(target),
    });
  },
  true // capture phase, so we see the click before the page handles it
);
