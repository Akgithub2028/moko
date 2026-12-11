import kit from "../Moko_Landing_Scene_Kit/manifest.json";

const SCENES = {
  dawn: "01_dawn_hero",
  forest: "02_forest_features",
  mycelium: "03_mycelium_integrations",
  golden: "04_golden_demo",
  midnight: "05_midnight_download",
} as const;

export type ForestScene = keyof typeof SCENES;
export type StageView = { a: ForestScene; b: ForestScene; k: number };

function url(path: string) {
  const [, directory, file] = path.split("/");
  return new URL(`../Moko_Landing_Scene_Kit/scenes/${directory}/${file}`, import.meta.url).href;
}

interface Layer {
  el: HTMLElement;
  poster: HTMLImageElement;
  loop?: HTMLImageElement;
}

function posterReady(layer: Layer) {
  return layer.poster.complete && layer.poster.naturalWidth > 0;
}

export class ForestStage {
  private readonly layers = new Map<ForestScene, Layer>();
  private lastVisible: Layer;

  constructor(private readonly root: HTMLElement) {
    const el = root.querySelector<HTMLElement>('[data-forest="forest"]')!;
    this.lastVisible = { el, poster: el.querySelector("img")! };
    this.layers.set("forest", this.lastVisible);
  }

  private layer(scene: ForestScene): Layer {
    const cached = this.layers.get(scene);
    if (cached) return cached;
    const el = document.createElement("div");
    el.className = "forest-layer";
    el.dataset.forest = scene;
    const poster = new Image();
    poster.alt = "";
    poster.decoding = "async";
    poster.src = url(kit.sections[SCENES[scene]].frames[0]);
    el.append(poster);
    const layer = { el, poster };
    this.layers.set(scene, layer);
    return layer;
  }

  draw(view: StageView, animate: boolean) {
    const requested = this.layer(view.a);
    const next = view.b === view.a ? null : this.layer(view.b);
    // Fast scrolling can make a scene the base before its poster has loaded.
    const base = posterReady(requested) ? requested : this.lastVisible;
    const top = next && next !== base && view.k > .002 ? next : null;
    const topReady = !!top && posterReady(top);
    this.lastVisible = topReady && view.k >= .5 ? top : base;
    for (const [scene, layer] of this.layers) {
      const visible = layer === base || layer === top;
      if (visible) {
        if (layer.el.parentElement !== this.root) this.root.append(layer.el);
        layer.el.style.zIndex = layer === top ? "2" : "1";
        layer.el.style.opacity = layer === base ? "1" : String(topReady ? view.k : 0);
      } else {
        layer.el.remove();
      }

      if (animate && visible && (layer === base || view.k > .25)) {
        if (layer.loop) continue;
        const loop = new Image();
        loop.alt = "";
        loop.className = "forest-loop";
        loop.decoding = "async";
        loop.addEventListener("load", () => loop.classList.add("ready"), { once: true });
        loop.src = url(kit.sections[SCENES[scene]].webp);
        layer.loop = loop;
        layer.el.append(loop);
      } else if (layer.loop) {
        layer.loop.remove();
        layer.loop = undefined;
      }
    }
  }

  stopMotion() {
    for (const layer of this.layers.values()) {
      layer.loop?.remove();
      layer.loop = undefined;
    }
  }
}
