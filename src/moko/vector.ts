import type { MokoState } from "./state";

// The bundled vectors are trusted assets. Loading the plain state logic in Node
// does not require Vite's asset loader.
const vectors = typeof import.meta.env === "object"
  ? import.meta.glob<string>("../../moko-assets/states/svg/*.svg", { eager: true, query: "?raw", import: "default" })
  : {};

export function mokoVector(state: MokoState) {
  return vectors[`../../moko-assets/states/svg/${state}.svg`];
}
