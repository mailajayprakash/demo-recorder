// Service worker: keeps recording state and captures a screenshot for every click.

const DEFAULT_STATE = { recording: false, steps: [], title: "Untitled demo", mode: "html" };

async function getState() {
  const { state } = await chrome.storage.local.get("state");
  return state || { ...DEFAULT_STATE };
}

async function setState(state) {
  // "flags" is a small separate key so content scripts in every tab can watch it cheaply.
  await chrome.storage.local.set({ state, flags: { recording: state.recording, mode: state.mode } });
  chrome.action.setBadgeText({ text: state.recording ? "REC" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#e11d48" });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    const state = await getState();

    switch (msg.type) {
      case "GET_STATE":
        sendResponse(state);
        return;

      case "START":
        await setState({
          recording: true,
          steps: [],
          title: msg.title || "Untitled demo",
          mode: msg.mode === "screenshot" ? "screenshot" : "html",
        });
        sendResponse({ ok: true });
        return;

      case "STOP":
        await setState({ ...state, recording: false });
        sendResponse({ ok: true });
        return;

      case "CLEAR":
        await setState({ ...DEFAULT_STATE, mode: state.mode || "html" });
        sendResponse({ ok: true });
        return;

      case "CLICK": {
        if (!state.recording || !sender.tab) {
          sendResponse({ ok: false });
          return;
        }
        // Screenshot of the visible area. In HTML mode it's the thumbnail and a fallback;
        // the full page comes from msg.snapshot, which the content script took before the click ran.
        const image = await chrome.tabs.captureVisibleTab(sender.tab.windowId, {
          format: "jpeg",
          quality: 80,
        });
        state.steps.push({
          id: crypto.randomUUID(),
          image,
          // Click position as a percentage of the viewport, so it scales in the player.
          x: msg.x,
          y: msg.y,
          label: msg.label,
          caption: msg.label ? `Click "${msg.label}"` : "Click here",
          url: sender.tab.url,
          // { html, url, viewport, scroll } in HTML mode, otherwise null
          snapshot: msg.snapshot || null,
          timestamp: Date.now(),
        });
        await setState(state);
        sendResponse({ ok: true, count: state.steps.length });
        return;
      }

      case "EXPORT": {
        const demo = {
          version: 1,
          title: state.title,
          createdAt: new Date().toISOString(),
          steps: state.steps,
        };
        const json = JSON.stringify(demo);
        const url = "data:application/json;base64," + btoa(unescape(encodeURIComponent(json)));
        await chrome.downloads.download({
          url,
          filename: `${state.title.replace(/[^\w\- ]+/g, "").trim() || "demo"}.demo.json`,
          saveAs: true,
        });
        sendResponse({ ok: true });
        return;
      }
    }
  })();
  return true; // keep the message channel open for the async response
});
