const $ = (id) => document.getElementById(id);
const send = (msg) => chrome.runtime.sendMessage(msg);

async function render() {
  const state = await send({ type: "GET_STATE" });
  $("status").textContent = state.recording
    ? `Recording… ${state.steps.length} step(s)`
    : `Idle · ${state.steps.length} step(s) captured`;
  $("title").value = state.title;
  $("mode").value = state.mode || "html";
  $("mode").disabled = state.recording;
  $("start").hidden = state.recording;
  $("stop").hidden = !state.recording;
  $("export").disabled = state.steps.length === 0;
}

$("start").onclick = async () => {
  await send({ type: "START", title: $("title").value.trim() || "Untitled demo", mode: $("mode").value });
  render();
};
$("stop").onclick = async () => { await send({ type: "STOP" }); render(); };
$("export").onclick = () => send({ type: "EXPORT" });
$("clear").onclick = async () => { await send({ type: "CLEAR" }); render(); };

render();
