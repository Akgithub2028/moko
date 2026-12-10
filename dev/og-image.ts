// The website's social card (site/public/og.jpg, 1200×630): a golden-hour
// woodland with Moko and the tagline.

import "@fontsource-variable/nunito/wght.css";
import woodland from "../Moko_Landing_Scene_Kit/scenes/01_dawn_hero/01_dawn_hero_frame_01.png?url";

const W = 1200;
const H = 630;
const canvas = document.getElementById("og") as HTMLCanvasElement;
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d")!;

const image = new Image();
image.src = woodland;
await image.decode();
ctx.drawImage(image, 0, 0, W, H);
const veil = ctx.createLinearGradient(560, 0, W, 0);
veil.addColorStop(0, "#fae3cd00");
veil.addColorStop(1, "#fae3cdbb");
ctx.fillStyle = veil;
ctx.fillRect(560, 0, W - 560, H);

const FONT = `"Nunito Variable", ui-rounded, system-ui, sans-serif`;
await document.fonts.load(`900 130px "Nunito Variable"`);
await document.fonts.load(`700 38px "Nunito Variable"`);

const x = 590;
ctx.fillStyle = "#0a0a0a";
ctx.textBaseline = "alphabetic";
ctx.font = `900 150px ${FONT}`;
ctx.fillText("Moko", x - 6, 310);
ctx.fillStyle = "#1a1a1a";
// The tagline on two lines, as large as fits.
const lines = ["Your coding agents,", "at a glance."];
let size = 40;
for (; size > 24; size--) {
  ctx.font = `750 ${size}px ${FONT}`;
  if (Math.max(...lines.map((l) => ctx.measureText(l).width)) <= W - x - 44) break;
}
lines.forEach((line, i) => ctx.fillText(line, x, 372 + i * size * 1.28));
ctx.font = `700 22px ${FONT}`;
ctx.fillStyle = "rgba(10,10,10,0.7)";
ctx.fillText("Free and open source · Windows and Linux", x, 500);

document.title = "ready";
