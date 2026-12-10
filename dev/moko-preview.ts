import "../src/moko/mascot.css";
import { MokoMascot, mokoPng } from "../src/moko/mascot";
import { mokoEventState, mokoGroup, mokoStates, type MokoGroup, type MokoState } from "../src/moko/state";

const mascot = new MokoMascot();
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
byId("mascot").append(mascot.el);
const count = byId<HTMLInputElement>("count");
const keys = Object.keys(mokoStates) as MokoState[];
const buttons = new Map<MokoState, HTMLButtonElement>();
let selected: MokoState | null = "idle";
let group: MokoGroup = { state: "idle", count: 0, sprites: ["idle"] };

function render(replay = false) {
  mascot.set(group, true, replay);
  byId("current").textContent = selected ? mokoStates[selected].label : mokoStates[group.state].label;
  byId("detail").textContent = group.count > 1 ? `${group.count} active sessions` : mokoStates[group.state].animation ? "SVG + animated WebP" : "SVG";
  for (const [state, button] of buttons) button.setAttribute("aria-pressed", String(state === selected));
}

function parallelCount() {
  return Math.min(999, Math.max(2, Math.trunc(count.valueAsNumber || 2)));
}

function select(state: MokoState) {
  selected = state;
  if (state === "multiple-agents") {
    const total = parallelCount();
    const sprites: MokoState[] = total === 2 ? ["working", "starting"] : ["working", "starting", "working"];
    group = { state: sprites[0], count: total, sprites };
  } else {
    group = { state, count: 0, sprites: [state] };
  }
  render();
}

for (const state of keys) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.state = state;
  button.append(mokoPng(state), mokoStates[state].label);
  button.addEventListener("click", () => select(state));
  byId("states").append(button);
  buttons.set(state, button);
}

byId("replay").addEventListener("click", () => render(true));
count.addEventListener("input", () => select("multiple-agents"));
byId("priority").addEventListener("click", () => {
  selected = null;
  const now = Date.now();
  const total = Math.max(parallelCount(), 3);
  count.valueAsNumber = total;
  const events = ["PermissionRequest", "StopFailure"];
  const sessions = Array.from({ length: total }, (_, i) => ({
    key: String(i), seen: now, moko: mokoEventState({ hook_event_name: events[i] ?? "UserPromptSubmit" }),
  }));
  group = mokoGroup(sessions, { key: "0", question: false }, false, "idle", now);
  render();
});
const media = matchMedia("(prefers-reduced-motion: reduce)");
function syncMotion() {
  byId<HTMLButtonElement>("replay").disabled = media.matches;
  byId("motion").textContent = media.matches ? "Reduced motion enabled" : "";
}
media.addEventListener("change", syncMotion);
syncMotion();
render();
