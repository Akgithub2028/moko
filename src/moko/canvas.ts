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
const faces = new Map<string, HTMLImageElement>();
const approvalBoard = /<g data-moko-approval-board="">([^]*?)<\/g>/;

export interface MokoArt {
  workDotTime?: number;
  questionBadge?: boolean;
  closedLaptop?: boolean;
  grumpy?: boolean;
  spiralEyes?: boolean;
  approvalTumble?: {
    bodyX: number;
    bodyY: number;
    bodyTilt: number;
    boardY: number;
    boardTilt: number;
  };
}

const workDots = [
  [101, 12],
  [111, 18],
  [114, 28],
] as const;

// Reuse the supplied vector with just its eyes detached, so the same artwork
// can follow the pointer and inherit the existing engine's blinks and emotes.
export function paintReactiveMoko(
  ctx: CanvasRenderingContext2D, state: MokoState, size: number, face: Face, art?: MokoArt,
): boolean {
  if (typeof Image === "undefined") return false;
  const closed = state === "working" && art?.closedLaptop;
  const dotTime = state === "working" && !closed ? art?.workDotTime : undefined;
  const animateDots = dotTime !== undefined;
  const question = state === "needs-approval" && art?.questionBadge;
  const tumble = question ? art?.approvalTumble : undefined;
  const grumpy = state === "neutral" && art?.grumpy;
  const key = grumpy ? "neutral:grumpy" : closed ? "working:closed" : animateDots ? "working:dots"
    : tumble ? "approval:tumble" : question ? "approval:question" : state;
  let sprite = faces.get(key);
  if (!sprite) {
    const vector = mokoVector(state);
    if (!vector?.includes("data-moko-eyes")) return paintMoko(ctx, state, size);
    let artSvg = vector.replace(/<g data-moko-eyes=""[^>]*>[\s\S]*?<\/g>/, "");
    if (grumpy) {
      artSvg = artSvg.replace(/<path data-moko-mouth=""[^>]*\/>/,
        '<path d="M59 87 Q64 82 69 87" fill="none" stroke="#432819" stroke-width="2.4" stroke-linecap="round"/>');
    }
    if (animateDots || closed) artSvg = artSvg.replace(/<g data-moko-work-dots="">[^]*?<\/g>/, "");
    if (closed) {
      artSvg = artSvg.replace(/<g data-moko-laptop="">[^]*?<\/g>/,
        '<path d="M65 105 H105 L112 109 H60 Z" fill="#77747A" stroke="#432819" stroke-width="3" stroke-linejoin="round"/>');
    }
    if (question) {
      artSvg = artSvg.replace(/<path data-moko-approval-mark=""[^>]*\/>/,
        '<path d="M100 21a4 4 0 1 1 6 3.4q-2 1.2-2 3.4" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="104" cy="32" r="1.4" fill="#fff"/>');
    }
    if (tumble) {
      const board = artSvg.match(approvalBoard);
      if (board) {
        const image = new Image();
        image.src = "data:image/svg+xml," + encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">${board[1]}</svg>`,
        );
        faces.set("approval:board", image);
        artSvg = artSvg.replace(approvalBoard, "");
      }
    }
    sprite = new Image();
    sprite.src = "data:image/svg+xml," + encodeURIComponent(artSvg);
    faces.set(key, sprite);
  }
  if (!sprite.complete || !sprite.naturalWidth) return paintMoko(ctx, state, size);
  const board = tumble ? faces.get("approval:board") : undefined;
  if (tumble && !board?.naturalWidth) return paintMoko(ctx, state, size);

  ctx.save();
  ctx.scale(size / 128, size / 128);
  if (tumble) {
    ctx.translate(tumble.bodyX, tumble.bodyY + 31);
    ctx.rotate(tumble.bodyTilt);
    ctx.translate(0, -31);
  }
  ctx.drawImage(sprite, -64, -64, 128, 128);
  if (dotTime !== undefined) {
    for (const [i, [x, y]] of workDots.entries()) {
      const step = (dotTime / 280 - i + 5) % 5;
      const lift = step < 1.6 ? Math.sin(Math.PI * step / 1.6) : 0;
      ctx.fillStyle = lift > .25 ? "#4389E8" : "#BFD9F7";
      ctx.beginPath();
      ctx.arc(x - 64, y - 64 - 2.5 * lift, 2.4 + .6 * lift, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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
    if (question && art?.spiralEyes) {
      ctx.lineWidth = 1.5;
      ctx.moveTo(x, 0);
      for (let angle = 0.25; angle <= 4 * Math.PI; angle += 0.25) {
        const radius = angle * 0.42;
        ctx.lineTo(x + Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.stroke();
    } else if (grumpy) {
      ctx.ellipse(x, y + 0.5, 2.8, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + side * 4, y - 6);
      ctx.lineTo(x - side * 4, y - 2.5);
      ctx.stroke();
    } else if (face.expression === "happy" || face.expression === "closed" || (face.expression === "wink" && side < 0)) {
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
  if (tumble && board) {
    ctx.save();
    ctx.scale(size / 128, size / 128);
    ctx.translate(tumble.boardY * 0.34, 36 + tumble.boardY);
    ctx.rotate(tumble.boardTilt);
    ctx.drawImage(board, -64, -100, 128, 128);
    ctx.restore();
  }
  return true;
}
