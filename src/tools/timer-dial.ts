import { onWhite } from "../core/theme";
import { mokoCanvasImage, paintMoko } from "../moko/canvas";
import type { MokoState } from "../moko/state";

export type TimerMood = "idle" | "timer" | "focus" | "break" | "paused" | "rang";

const W = 104;
const H = 100;
const RADIUS = 33;
const TOP = -Math.PI / 2;
const POSES: Record<TimerMood, MokoState> = {
  idle: "idle", timer: "neutral", focus: "working", break: "idle", paused: "on-hold", rang: "completed",
};
const COLORS: Record<TimerMood, string> = {
  idle: "#c56b3e", timer: "#c56b3e", focus: "#8780e4", break: "#4c9e72", paused: "#8d8490", rang: "#c58a38",
};

/** Elapsed time circles Moko, whose pose reflects the active timer. */
export class TimerDial {
  readonly el = document.createElement("canvas");
  private readonly ctx = this.el.getContext("2d");
  private loading?: HTMLImageElement;
  private last = 0;
  private level = 0;
  mood: TimerMood = "idle";
  progress = 0;

  constructor() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.el.className = "timer-dial";
    this.el.setAttribute("aria-hidden", "true");
    this.el.width = W * dpr;
    this.el.height = H * dpr;
    this.el.style.width = `${W}px`;
    this.el.style.height = `${H}px`;
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  frame(nowMs: number): boolean {
    const dt = this.last ? Math.min(0.05, (nowMs - this.last) / 1000) : 0;
    this.last = nowMs;
    const settling = this.mood !== "idle" && this.mood !== "rang" && Math.abs(this.progress - this.level) > 0.002;
    this.level = settling ? this.level + (this.progress - this.level) * dt * 12 : this.progress;
    this.draw();
    return settling;
  }

  private draw() {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = onWhite() ? "#00000022" : "#ffffff24";
    ctx.beginPath();
    ctx.arc(0, 0, RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    if (this.level > 0) {
      ctx.strokeStyle = COLORS[this.mood];
      ctx.beginPath();
      ctx.arc(0, 0, RADIUS, TOP, TOP + this.level * Math.PI * 2);
      ctx.stroke();
    }

    const pose = POSES[this.mood];
    const image = mokoCanvasImage(pose);
    if (image && !image.complete && this.loading !== image) {
      this.loading = image;
      image.addEventListener("load", () => {
        if (this.loading !== image) return;
        this.loading = undefined;
        this.draw();
      }, { once: true });
    }
    paintMoko(ctx, pose, 58);
    ctx.restore();
  }
}
