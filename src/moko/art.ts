import { mokoStates, type MokoState } from "./state";

export function mokoSvgUrl(state: MokoState): string {
  const file = mokoStates[state].svg.split("/").pop();
  return new URL(`../../moko-assets/states/svg/${file}`, import.meta.url).href;
}

export function mokoMark(size: number, className: string): HTMLImageElement {
  const image = document.createElement("img");
  image.width = image.height = size;
  image.className = className;
  image.src = mokoSvgUrl("neutral");
  image.alt = "";
  image.draggable = false;
  return image;
}
