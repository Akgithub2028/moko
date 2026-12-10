// The original scrolling landing page, backed by the supplied woodland scenes.
import { BotEngine } from "../src/cloud/engine";
import { Sound } from "../src/core/sound";
import type { BotEmoteName, BotStateName } from "../src/core/layout";
import { Ambient, type AmbientScene } from "./ambient";
import { ForestStage, type ForestScene as SceneName, type StageView } from "./forest-stage";
import { mokoMark, constellation } from "../src/hub/constellation";

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const motion = matchMedia("(prefers-reduced-motion: reduce)");
let still = motion.matches;
const stageEl = $(".stage");
const mokoCanvas = $<HTMLCanvasElement>(".moko-layer");
const journey = $(".journey");
const forest = new ForestStage($(".forest-stage"));

function stageCss(): { w: number; h: number } {
  return { w: Math.max(1, stageEl.clientWidth), h: Math.max(1, stageEl.clientHeight) };
}

function setTone(view: StageView) {
  const scene = view.k < .5 ? view.a : view.b;
  const tone = scene === "mycelium" || scene === "midnight" ? "dark" : "light";
  const root = document.documentElement;
  if (root.dataset.tone !== tone) root.dataset.tone = tone;
  if (root.dataset.forestTone !== scene) root.dataset.forestTone = scene;
}

// ── Moko ──────────────────────────────────────────────────────────────────────

/** The engine, with a slow breath at rest (as in the wallpaper) scaled from his base. */
class SiteMoko extends BotEngine {
  breath = 0;

  override draw(x: CanvasRenderingContext2D, W: number, H: number) {
    if (Math.abs(this.breath) < 1e-4) {
      super.draw(x, W, H);
      return;
    }
    const R = W * 0.3;
    const base = H / 2 + this.particleOverhang / 2 + R * 0.94;
    x.save();
    x.translate(W / 2, base);
    x.scale(1 - this.breath * 0.57, 1 + this.breath);
    x.translate(-W / 2, -base);
    super.draw(x, W, H);
    x.restore();
  }
}

const engine = new SiteMoko(true);
engine.setState("idle", true);
const mokoCtx = mokoCanvas.getContext("2d")!;
const poke = $<HTMLButtonElement>(".poke");

function sizeMoko() {
  const { w, h } = stageCss();
  const scale = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(2.5e6 / (w * h)));
  mokoCanvas.width = Math.round(w * scale);
  mokoCanvas.height = Math.round(h * scale);
}

type MokoPlacement = { x: number; y: number; size: number };

// ── The steps of the journey ──────────────────────────────────────────────────

type Kind = "hero" | "feature" | "away";

interface Step {
  el: HTMLElement;
  scene: SceneName;
  mood: BotStateName;
  kind: Kind;
  /** Its middle, in page pixels. */
  center: number;
}

const steps: Step[] = [...document.querySelectorAll<HTMLElement>(".step")].map((el) => ({
  el,
  scene: (el.dataset.scene ?? "forest") as SceneName,
  mood: (el.dataset.mood ?? "idle") as BotStateName,
  kind: el.classList.contains("hero") ? "hero" : el.hasAttribute("data-away") ? "away" : "feature",
  center: 0,
}));

/** Where Moko floats for each kind of step, as fractions of the stage. */
const places: Record<Kind, MokoPlacement> = {
  hero: { x: 0.5, y: 0.36, size: 0.3 },
  feature: { x: 0.25, y: 0.5, size: 0.3 },
  away: { x: 0.5, y: -0.4, size: 0.24 },
};

let narrow = false;

function measure() {
  const scrollY = window.scrollY;
  for (const s of steps) {
    // A feature's moment is when its card is in the middle of the screen.
    const r = (s.el.querySelector(".card") ?? s.el).getBoundingClientRect();
    s.center = r.top + scrollY + r.height / 2;
  }
  const { w, h } = stageCss();
  narrow = w < 900;

  // Hero: big, in the middle of the room left above the words.
  const hero = steps[0].el;
  const copy = hero.querySelector<HTMLElement>(".hero-copy")!;
  const top = 64;
  const bottom = copy.getBoundingClientRect().top - hero.getBoundingClientRect().top - 8;
  const room = Math.max(120, bottom - top);
  const body = clamp(Math.min(room * 1.08, w * 0.62, h * 0.44), 90, 520);
  places.hero = { x: 0.5, y: (top + room * 0.54) / h, size: body / h };

  // Features: beside the cards on a wide screen, above them on a narrow one.
  if (narrow) {
    const b = Math.min(w * 0.44, h * 0.2);
    places.feature = { x: 0.5, y: 0.22, size: b / h };
  } else {
    const card = document.querySelector<HTMLElement>(".feature .card")!;
    const left = card.getBoundingClientRect().left;
    const b = Math.min(left * 0.6, h * 0.36, 440);
    places.feature = { x: left / 2 / w, y: 0.5, size: b / h };
  }
  // Flying home, up to the top of the screen where the island lives.
  places.away = { x: 0.5, y: -0.45, size: places.feature.size * 0.8 };
}

interface ScrollState {
  view: StageView;
  place: MokoPlacement;
  mood: BotStateName;
  step: Step;
}

/** Where the scroll is: which scenes, how far between them, where Moko is. */
function scrollState(): ScrollState {
  const c = window.scrollY + window.innerHeight / 2;
  let i = 0;
  while (i < steps.length - 1 && steps[i + 1].center <= c) i++;
  const a = steps[i];
  const b = steps[Math.min(steps.length - 1, i + 1)];
  const t = a === b ? 0 : clamp((c - a.center) / (b.center - a.center), 0, 1);
  const k = smooth(0.3, 0.7, t);
  const m = smooth(0.08, 0.92, t);
  const pa = places[a.kind];
  const pb = places[b.kind];
  return {
    view: { a: a.scene, b: b.scene, k: a.scene === b.scene ? 0 : k },
    place: { x: lerp(pa.x, pb.x, m), y: lerp(pa.y, pb.y, m), size: lerp(pa.size, pb.size, m) },
    mood: t < 0.5 ? a.mood : b.mood,
    step: t < 0.5 ? a : b,
  };
}

// ── Pointer, pokes and moods ──────────────────────────────────────────────────

let pointer: { x: number; y: number; at: number; touch: boolean } | null = null;
const notePointer = (e: PointerEvent) => {
  pointer = { x: e.clientX, y: e.clientY, at: performance.now(), touch: e.pointerType !== "mouse" };
};
window.addEventListener("pointermove", notePointer, { passive: true });
window.addEventListener("pointerdown", notePointer, { passive: true });
document.addEventListener("mouseout", (e) => {
  if (!e.relatedTarget) pointer = null;
});

let dizzyUntil = 0;
let mood: BotStateName = "idle";
let activeStep: Step = steps[0];
let lastPoke = 0;

poke.addEventListener("click", () => {
  lastPoke = performance.now();
  engine.slap();
});

engine.onDizzy = () => {
  dizzyUntil = performance.now() + 3300;
  engine.setState("dizzy");
};

let lastReaction = 0;
for (const el of document.querySelectorAll<HTMLElement>("[data-react]")) {
  el.addEventListener("pointerenter", () => {
    const now = performance.now();
    if (now - lastReaction < 2500 || engine.state === "dizzy" || activeStep.kind !== "hero") return;
    lastReaction = now;
    engine.triggerEmote(el.dataset.react as BotEmoteName, 1.6);
  });
}

function setMood(next: BotStateName, step: Step) {
  const prev = activeStep;
  activeStep = step;
  if (next === mood && prev.kind === step.kind) return;
  mood = next;
  if (engine.state === "dizzy") return;
  engine.setState(next);
  if (still) return;
  if (step.kind === "away" && prev.kind !== "away") engine.greet(); // waves goodbye as he flies home
  else if (step.kind === "hero" && prev.kind !== "hero") engine.triggerEmote("happy");
}

let nextIdle = performance.now() + 9000;
function idleLife(now: number) {
  if (still || activeStep.kind !== "hero" || engine.state !== "idle" || now < nextIdle) return;
  nextIdle = now + 9000 + Math.random() * 7000;
  if (now - lastPoke < 6000) return;
  const pick = Math.random();
  if (pick < 0.4) engine.triggerEmote("wink", 1.4);
  else if (pick < 0.75) engine.triggerEmote("happy", 1.6);
  else engine.greet();
}

// The demo changes the woodland when its mood settles.
const tryStep = steps.find((s) => s.el.id === "try");
const DEMO_SETTLE_MS = 1500;
const DEMO_FADE_MS = 1050;
let demoFade: { from: SceneName; at: number } = { from: "golden", at: -Infinity };

function demoScene(mood: BotStateName): SceneName {
  if (mood === "error" || mood === "ratelimit") return "mycelium";
  if (mood === "sleeping") return "midnight";
  if (mood === "working" || mood === "thinking" || mood === "searching") return "forest";
  return "golden";
}

function setDemoScene(next: SceneName) {
  if (!tryStep || tryStep.scene === next) return;
  const now = performance.now();
  const fading = now - demoFade.at < DEMO_FADE_MS;
  // Mid-fade, the new woodland scene starts from whichever one shows the most.
  const from = fading && now - demoFade.at < DEMO_FADE_MS / 2 ? demoFade.from : tryStep.scene;
  demoFade = { from, at: still ? -Infinity : now };
  tryStep.scene = next;
}

/** Settled at the demo, a new woodland scene fades in over the one before. */
function demoView(st: ScrollState, now: number): StageView {
  const { view } = st;
  if (!tryStep || st.step !== tryStep || view.a !== view.b) return view;
  const k = (now - demoFade.at) / DEMO_FADE_MS;
  if (k >= 1 || demoFade.from === tryStep.scene) return view;
  return { a: demoFade.from, b: tryStep.scene, k: smooth(0, 1, k) };
}

// ── The frame loop ────────────────────────────────────────────────────────────

let running = false;
let raf = 0;
let last = performance.now();
let lastDraw = 0;
let sentView: StageView = { a: "forest", b: "forest", k: 0 };
/** How far the forest has faded into night while he is dizzy (0…1). */
let dizzyScene = 0;
let pokeShown = true;

// The page's y grows downwards; Moko's lookY points up (above 0, he looks up).
function look(cx: number, cy: number, body: number, now: number) {
  const fresh = pointer && (!pointer.touch || now - pointer.at < 2500);
  if (fresh && pointer) {
    engine.lookX = clamp((pointer.x - cx) / (body * 1.4), -1, 1);
    engine.lookY = clamp((cy - pointer.y) / (body * 1.1), -1, 1);
    return;
  }
  const s = now / 1000;
  const drift = still ? 0 : 1;
  if (activeStep.kind === "feature") {
    // Watching the card.
    engine.lookX = (narrow ? 0 : 0.55) + Math.sin(s * 0.4) * 0.08 * drift;
    engine.lookY = (narrow ? -0.6 : -0.12) + Math.sin(s * 0.31) * 0.06 * drift;
  } else {
    engine.lookX = (Math.sin(s * 0.33) * 0.45 + Math.sin(s * 0.13 + 1) * 0.25) * drift;
    engine.lookY = (0.05 - Math.sin(s * 0.27 + 2) * 0.25) * drift;
  }
}

function frame(now: number) {
  raf = 0;
  if (!running) return;
  raf = requestAnimationFrame(frame);
  // 60 frames a second is plenty, even on a 120 Hz screen.
  if (now - lastDraw < 1000 / 62) return;
  lastDraw = now;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const st = scrollState();
  setMood(st.mood, st.step);

  if (dizzyUntil && now > dizzyUntil) {
    dizzyUntil = 0;
    engine.setState(mood);
    engine.triggerEmote("happy");
  }
  dizzyScene = clamp(dizzyScene + (dizzyUntil ? dt / 0.7 : -dt / 1.2), 0, 1);
  let view = demoView(st, now);
  if (!still && dizzyScene > 0.001) {
    const here = (view.k < 0.5 ? view.a : view.b) as SceneName;
    if (here !== "midnight") view = { a: here, b: "midnight", k: smooth(0, 1, dizzyScene) };
  }
  if (still) {
    const scene = view.k < .5 ? view.a : view.b;
    view = { a: scene, b: scene, k: 0 };
  }
  sentView = view;
  forest.draw(view, !still);
  setTone(view);
  if (soundOn) ambient.setScene(ambientScene(view));

  const W = mokoCanvas.width;
  const H = mokoCanvas.height;
  const { w: cw, h: ch } = stageCss();
  const place = st.place;
  const body = place.size * ch;
  const t = now / 1000;
  const floatY = still ? 0 : Math.sin(t * 0.55) * 0.012 * ch * Math.min(1, place.size / 0.2);
  const driftX = still ? 0 : Math.sin(t * 0.17) * 0.004 * ch;
  const cx = place.x * cw + driftX;
  const cy = place.y * ch + floatY;
  const visible = cy + body > -20 && cy - body < ch + 20;

  look(cx, cy, body, now);
  idleLife(now);
  engine.breath = still || engine.state === "sleeping" || engine.state === "dizzy" ? 0 : Math.sin(t * 1.6) * 0.012;
  engine.update(dt);

  mokoCtx.setTransform(1, 0, 0, 1, 0, 0);
  mokoCtx.clearRect(0, 0, W, H);
  if (visible) {
    const box = body / .66;
    const sx = W / cw;
    const sy = H / ch;
    mokoCtx.setTransform(sx, 0, 0, sy, (cx - box / 2) * sx, (cy - box / 2) * sy);
    engine.particleOverhang = 0;
    engine.draw(mokoCtx, box, box);
  }

  if (visible !== pokeShown) {
    pokeShown = visible;
    poke.hidden = !visible;
  }
  if (visible) {
    const pw = body * 0.98;
    const ph = body * 0.78;
    poke.style.width = `${pw}px`;
    poke.style.height = `${ph}px`;
    poke.style.transform = `translate(${cx - pw / 2}px, ${cy - ph / 2 + body * 0.04}px)`;
  }
}

function setRunning(on: boolean) {
  if (on === running) return;
  running = on;
  if (!on) forest.stopMotion();
  if (on && !raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

let journeyVisible = true;
const updateRunning = () => setRunning(journeyVisible && document.visibilityState === "visible");
new IntersectionObserver(([e]) => {
  journeyVisible = e.isIntersecting;
  updateRunning();
}).observe(journey);
document.addEventListener("visibilitychange", updateRunning);

// ── Sizes ─────────────────────────────────────────────────────────────────────

let sized = "";
function resize() {
  const { w, h } = stageCss();
  const key = `${w}x${h}`;
  measure();
  if (key === sized) return;
  sized = key;
  sizeMoko();
}

let resizeTimer = 0;
const onResize = () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(resize, 150);
};
const watchSizes = new ResizeObserver(onResize);
for (const el of [stageEl, journey, $(".hero-copy")]) watchSizes.observe(el);
void document.fonts?.ready.then(() => measure());

motion.addEventListener("change", () => {
  still = motion.matches;
  if (still) forest.stopMotion();
});

// ── Screenshots ───────────────────────────────────────────────────────────────

// Leave the drawn island placeholder in place if a screenshot fails to load.
for (const img of document.querySelectorAll<HTMLImageElement>(".shot img")) {
  const figure = img.closest<HTMLElement>(".shot")!;
  const empty = () => {
    figure.classList.add("empty");
    figure.setAttribute("role", "img");
    figure.setAttribute("aria-label", img.alt);
  };
  const loaded = () => img.classList.add("loaded");
  if (img.complete && img.naturalWidth > 0) loaded();
  else {
    img.addEventListener("load", loaded, { once: true });
    img.addEventListener("error", empty, { once: true });
  }
}

// ── Try it ────────────────────────────────────────────────────────────────────

const demo = $(".demo");
const demoBox = $(".demo-box");
const demoFrame = $<HTMLIFrameElement>(".demo-frame");
// The island sits directly over the woodland scene.
const DEMO_URL = `${import.meta.env.DEV ? "/demo.html" : "./demo.html"}?bg=transparent`;

new ResizeObserver(() => {
  demoBox.style.setProperty("--demo-scale", String(demoBox.clientWidth / 900));
}).observe(demoBox);

/** The moments under the demo: each plays now, live, on the island. */
const playButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-play]")];
for (const b of playButtons) {
  b.addEventListener("click", () => {
    demoFrame.contentWindow?.postMessage({ type: "moko-demo-play", scene: b.dataset.play }, location.origin);
  });
}

const demoWatch = new IntersectionObserver(
  ([e]) => {
    if (!e.isIntersecting) return;
    demoWatch.disconnect();
    void (async () => {
      let ok = false;
      try {
        const res = await fetch(DEMO_URL, { method: "HEAD", cache: "no-store" });
        ok = res.ok && (res.headers.get("content-type") ?? "text/html").includes("html");
      } catch {
        ok = false;
      }
      if (!ok) {
        demo.dataset.state = "missing";
        return;
      }
      demoFrame.addEventListener(
        "load",
        () => {
          demo.dataset.state = "ready";
          demoFrame.removeAttribute("tabindex");
          for (const b of playButtons) b.disabled = false;
          tellDemoSound();
        },
        { once: true },
      );
      demoFrame.src = DEMO_URL;
      setTimeout(() => {
        if (demo.dataset.state === "waiting") demo.dataset.state = "missing";
      }, 15000);
    })();
  },
  { rootMargin: "800px 0px" },
);
demoWatch.observe(demo);

let demoPending: number | undefined;
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.source !== demoFrame.contentWindow) return;
  const data = e.data as { type?: unknown; mood?: unknown } | null;
  if (data?.type !== "moko-demo-mood" || typeof data.mood !== "string") return;
  const next = demoScene(data.mood as BotStateName);
  window.clearTimeout(demoPending);
  demoPending = window.setTimeout(() => setDemoScene(next), DEMO_SETTLE_MS);
});

// ── Sound ─────────────────────────────────────────────────────────────────────

// One switch for the woodland ambience and
// Moko's own sounds on top — his on this page (pokes, his greeting) and the
// island's in the demo. Off until the visitor turns it on.

const soundButton = $<HTMLButtonElement>(".nav-sound");
const ambient = new Ambient();
let soundOn = false;
Sound.setEnabled(false);
// The top of the app's slider: here his sounds sit on the bed, not on silence.
Sound.setVolume(0.2);

const SOUND_SCENES: Record<SceneName, AmbientScene> = {
  dawn: "sunset", forest: "clear", mycelium: "cloudy", golden: "golden", midnight: "night",
};

function ambientScene(view: StageView): AmbientScene {
  return SOUND_SCENES[view.k < .5 ? view.a : view.b];
}

function tellDemoSound() {
  if (demo.dataset.state !== "ready") return;
  demoFrame.contentWindow?.postMessage({ type: "moko-demo-sound", on: soundOn }, location.origin);
}

function setSound(on: boolean) {
  soundOn = on;
  soundButton.setAttribute("aria-pressed", String(on));
  if (on) {
    ambient.setScene(ambientScene(sentView));
    ambient.start();
    void Sound.preload().then(() => Sound.resume());
  } else {
    ambient.stop();
  }
  Sound.setEnabled(on);
  Sound.resume();
  tellDemoSound();
}

soundButton.addEventListener("click", () => setSound(!soundOn));

// ── A little Moko napping in the footer ───────────────────────────────────────

// He sleeps until the pointer comes near, watches it, and nods off again
// once it has been still for a while. Drawn only while the footer is in view.
function footerMoko(canvas: HTMLCanvasElement) {
  const napper = new BotEngine(true);
  napper.setState("sleeping", true);
  const ctx = canvas.getContext("2d")!;
  const S = 100;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = S * dpr;
  canvas.height = S * dpr;
  let awakeUntil = 0;
  let dizzyTill = 0;
  let shown = false;
  let loop = 0;
  let prev = performance.now();
  napper.onDizzy = () => {
    dizzyTill = performance.now() + 2600;
    napper.setState("dizzy");
  };
  canvas.addEventListener("click", () => {
    awakeUntil = performance.now() + 6000;
    if (napper.state === "sleeping") napper.setState("idle");
    napper.slap();
  });
  const tick = (now: number) => {
    loop = 0;
    if (!shown) return;
    loop = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const r = canvas.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.6;
    const near = pointer && Math.hypot(pointer.x - cx, pointer.y - cy) < 260 && now - pointer.at < 400;
    if (near) {
      if (napper.state === "sleeping") {
        napper.setState("idle");
        napper.triggerEmote("surprised", 0.9);
      }
      awakeUntil = now + 4500;
    }
    if (dizzyTill && now > dizzyTill) {
      dizzyTill = 0;
      napper.setState("idle");
      napper.triggerEmote("happy");
    }
    if (!dizzyTill && napper.state === "idle" && now > awakeUntil) napper.setState("sleeping");
    if (pointer) {
      napper.lookX = clamp((pointer.x - cx) / 220, -1, 1);
      napper.lookY = clamp((cy - pointer.y) / 160, -1, 1);
    }
    napper.update(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.translate(11, 0);
    napper.particleOverhang = 22;
    napper.draw(ctx, S - 22, S);
  };
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting && document.visibilityState === "visible";
    if (shown && !loop) {
      prev = performance.now();
      loop = requestAnimationFrame(tick);
    }
  }).observe(canvas);
}

const napCanvas = document.querySelector<HTMLCanvasElement>(".foot-moko");
if (napCanvas) footerMoko(napCanvas);

// ── Moko's silhouette and his constellation ───────────────────────────────────

// The header's mark, and the setup's last screen under "Give Moko a star":
// every star lit, his eyes open (src/hub/constellation.ts, as in the app).
document.querySelector(".brand-mark")?.append(mokoMark(28));
document.querySelector(".star-moko")?.append(
  constellation(260, 210, { done: [true, true, true, true, true, true, true], current: -1, big: true }),
);

// ── Go ────────────────────────────────────────────────────────────────────────

resize();
const initial = scrollState();
sentView = initial.view;
mood = initial.mood;
activeStep = initial.step;
engine.setState(mood, true);
forest.draw(initial.view, !still);
setTone(initial.view);
mokoCanvas.classList.add("on");
$(".forest-note").classList.add("on");
if (!still) setTimeout(() => engine.greet(), 500);
updateRunning();
