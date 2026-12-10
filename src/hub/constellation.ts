// Moko's silhouette (cloud/shape.ts) as flat SVG: the window's logo, the mark
// beside the page you are on, and the constellation of the setup — one star
// per step on his outline. A finished step lights its star; two finished
// steps side by side light the outline between them; all of them, and he
// opens his eyes.

import { mokoMark as mark } from "../moko/art";

const NS = "http://www.w3.org/2000/svg";

function svg(w: number, h: number, cls: string): SVGSVGElement {
  const el = document.createElementNS(NS, "svg");
  el.setAttribute("viewBox", `0 0 ${w} ${h}`);
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("class", cls);
  return el;
}

function node(name: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** The outline from the supplied tray SVG, in its original 128px view box. */
const OUTLINE = "M34 66 Q34 100 64 100 Q94 100 94 66 Q119 73 117 55 Q108 16 64 12 Q20 16 11 55 Q9 73 34 66 Z";
const STARS = [[18, 39], [40, 20], [64, 12], [92, 24], [113, 44], [90, 84], [40, 86]] as const;

export function mokoMark(size = 26, cls = "moko-mark"): HTMLImageElement {
  return mark(size, cls);
}

export interface Sky {
  /** One per step, in order. */
  done: boolean[];
  /** The step being shown, or -1. */
  current: number;
  big: boolean;
}

/** The setup's constellation, `w` × `h`, white on the night (it always sits on black). */
export function constellation(w: number, h: number, sky: Sky): SVGSVGElement {
  const el = svg(w, h, sky.big ? "constellation" : "constellation mini");
  const edge = Math.min(w, h);
  const scale = edge / 128;
  const drawing = node("g", { transform: `translate(${(w - edge) / 2},${(h - edge) / 2}) scale(${scale})` });
  const all = STARS.every((_, i) => sky.done[i]);
  drawing.append(node("path", {
    d: OUTLINE, fill: "none", stroke: all ? "#ffd3b7" : "#ffffff5c",
    "stroke-width": 1.2, "stroke-linecap": "round",
    ...(all ? {} : { "stroke-dasharray": "0.4 3" }),
  }));
  STARS.forEach(([cx, cy], i) => {
    const lit = sky.done[i] || sky.current === i;
    drawing.append(node("circle", { cx, cy, r: lit ? 2.4 : 1.4, fill: lit ? "#ffae7b" : "#ffffff66" }));
  });
  if (all && sky.big) {
    for (const cx of [52, 76]) drawing.append(node("circle", { cx, cy: 77, r: 2.8, fill: "#ffe1cc" }));
  }
  el.append(drawing);
  return el;
}

/** A still field of faint stars on `canvas`: drawn once, and again on resize. */
export function starField(canvas: HTMLCanvasElement, seed = 7) {
  let drawn = false;
  const draw = () => {
    if (drawn && !canvas.isConnected) {
      observer.disconnect();
      return;
    }
    drawn = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const g = canvas.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let s = seed;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const count = Math.round((w * h) / 2600);
    for (let i = 0; i < count; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const big = rnd() > 0.94;
      g.fillStyle = `rgba(255,255,255,${(0.1 + rnd() * 0.32).toFixed(2)})`;
      g.beginPath();
      g.arc(x, y, big ? 1.1 : 0.3 + rnd() * 0.6, 0, Math.PI * 2);
      g.fill();
    }
  };
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
}
