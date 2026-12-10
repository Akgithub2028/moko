import { mokoVector } from "./vector";
import { mokoStates, type MokoState } from "./state";

const images = new Map<MokoState, HTMLImageElement>();

export function mokoCanvasImage(state: MokoState): HTMLImageElement | undefined {
  if (typeof Image === "undefined") return undefined;
  const cached = images.get(state);
  if (cached) return cached;
  const file = mokoStates[state].png[256].split("/").pop();
  const image = new Image();
  image.src = new URL(`../../moko-assets/states/png/256/${file}`, import.meta.url).href;
  images.set(state, image);
  return image;
}

export function paintMoko(ctx: CanvasRenderingContext2D, state: MokoState, size: number): boolean {
  const image = mokoCanvasImage(state);
  if (!image) return false;
  if (image.complete && image.naturalWidth) ctx.drawImage(image, -size / 2, -size / 2, size, size);
  return true;
}

type Face = { gazeX: number; gazeY: number; open: number; expression: string };
const faces = new Map<MokoState, HTMLImageElement>();

// Reuse the supplied vector with just its eyes detached, so the same artwork
// can follow the pointer and inherit the existing engine's blinks and emotes.
export function paintReactiveMoko(ctx: CanvasRenderingContext2D, state: MokoState, size: number, face: Face): boolean {
  if (typeof Image === "undefined") return false;
  let sprite = faces.get(state);
  if (!sprite) {
    const vector = mokoVector(state);
    if (!vector?.includes("data-moko-eyes")) return paintMoko(ctx, state, size);
    sprite = new Image();
    sprite.src = "data:image/svg+xml," + encodeURIComponent(vector.replace(/<g data-moko-eyes=""[^>]*>[\s\S]*?<\/g>/, ""));
    faces.set(state, sprite);
  }
  if (!sprite.complete || !sprite.naturalWidth) return paintMoko(ctx, state, size);

  ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  ctx.save();
  ctx.scale(size / 128, size / 128);
  ctx.translate(0, 21);
  const gazeX = Math.max(-4.5, Math.min(4.5, face.gazeX * 5));
  const gazeY = Math.max(-3, Math.min(3, face.gazeY * 3.5));
  ctx.fillStyle = ctx.strokeStyle = "#432819";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.25;
  for (const side of [-1, 1]) {
    const x = side * 11 + gazeX;
    const y = gazeY;
    ctx.beginPath();
    if (face.expression === "happy" || face.expression === "closed" || (face.expression === "wink" && side < 0)) {
      const curve = face.expression === "happy" ? -6 : 5;
      ctx.moveTo(x - 4, y);
      ctx.quadraticCurveTo(x, y + curve, x + 4, y);
      ctx.stroke();
    } else if (face.expression === "line" || face.expression === "flat" || face.open < .16) {
      ctx.moveTo(x - 3.5, y);
      ctx.lineTo(x + 3.5, y);
      ctx.stroke();
    } else if (face.expression === "heart") {
      ctx.moveTo(x, y + 5);
      ctx.bezierCurveTo(x - 11, y - 2, x - 4, y - 8, x, y - 3);
      ctx.bezierCurveTo(x + 4, y - 8, x + 11, y - 2, x, y + 5);
      ctx.fill();
    } else {
      const height = (face.expression === "wide" ? 4.8 : 3.5) * Math.max(.12, face.open);
      ctx.ellipse(x, y, 3.1, height, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  return true;
}
