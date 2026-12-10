import { mokoStates, type MokoGroup, type MokoState } from "./state";
import { h } from "../views/dom";
import { mokoVector } from "./vector";

import { mokoSvgUrl } from "./art";
export { mokoMark } from "./art";

function animationUrl(state: MokoState): string | null {
  const file = mokoStates[state].animation?.split("/").pop();
  return file ? new URL(`../../moko-assets/animations/${file}`, import.meta.url).href : null;
}

export function mokoPng(state: MokoState, size = 24, className = "moko-notice"): HTMLImageElement {
  const file = mokoStates[state].png[64].split("/").pop();
  const src = new URL(`../../moko-assets/states/png/64/${file}`, import.meta.url).href;
  return h("img", { class: className, src, width: size, height: size, alt: "", draggable: "false" });
}

export class MokoMascot {
  readonly el = h("div", { class: "moko-mascot", role: "img" });
  private readonly sprites = h("div", { class: "moko-sprites", "aria-hidden": "true" });
  private readonly count = h("span", { class: "moko-count", "aria-hidden": "true", hidden: true });
  private signature = "";
  private leader: MokoState | null = null;
  private transition: HTMLImageElement | null = null;
  private readonly motion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

  get reducedMotion(): boolean { return this.motion?.matches ?? false; }
  get state(): MokoState { return this.leader ?? "idle"; }
  get parallel(): boolean { return !this.count.hidden; }

  constructor() {
    this.el.append(this.sprites, this.count);
    this.motion?.addEventListener("change", () => this.stopTransition());
  }

  set(group: MokoGroup, animate = true, replay = false) {
    const signature = `${group.count}:${group.sprites.join(",")}`;
    if (!replay && signature === this.signature) return;
    this.signature = signature;
    const leaderChanged = replay || this.leader !== group.state;
    this.leader = group.state;
    this.stopTransition();
    const label = mokoStates[group.state].label;
    this.el.setAttribute("aria-label", group.count > 1 ? `Moko · ${label} · ${group.count} active sessions` : `Moko · ${label}`);
    this.el.dataset.state = group.state;
    this.count.textContent = String(group.count);
    this.count.hidden = group.count < 2;
    this.sprites.replaceChildren(...group.sprites.map((state) => {
      const sprite = h("span", { class: "moko-sprite", "data-state": state });
      const vector = mokoVector(state);
      if (vector) {
        const pose = h("span", { class: "moko-pose" });
        pose.innerHTML = vector;
        sprite.append(pose);
      } else {
        sprite.append(h("img", { class: "moko-pose", src: mokoSvgUrl(state), alt: "", draggable: "false" }));
      }
      return sprite;
    }));
    if (!leaderChanged || !animate || this.motion?.matches) return;
    const src = animationUrl(group.state);
    if (!src) return;
    const sprite = this.sprites.firstElementChild;
    const image = h("img", { class: "moko-transition", alt: "", draggable: "false" });
    this.transition = image;
    image.addEventListener("load", () => {
      if (this.transition === image) sprite?.append(image);
    }, { once: true });
    image.addEventListener("animationend", () => {
      if (this.transition === image) this.stopTransition();
    }, { once: true });
    image.addEventListener("error", () => {
      if (this.transition === image) this.stopTransition();
    }, { once: true });
    image.src = src;
  }

  look(x: number, y: number) {
    if (this.reducedMotion || this.el.hidden) return;
    this.el.style.setProperty("--moko-look-x", `${x * 3.5}px`);
    this.el.style.setProperty("--moko-look-y", `${y * 2.2}px`);
  }

  react() {
    if (this.reducedMotion || this.el.hidden) return;
    this.sprites.getAnimations?.().forEach((animation) => animation.cancel());
    this.sprites.animate?.([
      { transform: "scale(1)" },
      { transform: "translateY(-2px) scale(1.04)" },
      { transform: "scale(1)" },
    ], { duration: 280, easing: "ease-out" });
  }

  stopTransition() {
    if (!this.transition) return;
    this.transition.removeAttribute("src");
    this.transition.remove();
    this.transition = null;
  }
}
