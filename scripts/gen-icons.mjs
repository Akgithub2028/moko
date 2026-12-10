// Sync the packaged icons from the supplied Moko mascot assets.
import { copyFileSync } from "node:fs";

const icons = [
  ["app-icon-512.png", "src-tauri/icons/icon.png"],
  ["app-icon.ico", "src-tauri/icons/icon.ico"],
  ["moko-32.png", "src-tauri/icons/32x32.png"],
  ["moko-128.png", "src-tauri/icons/128x128.png"],
  ["moko-256.png", "src-tauri/icons/128x128@2x.png"],
  ["moko-32.png", "extension/icons/32.png"],
  ["moko-128.png", "extension/icons/128.png"],
];

for (const [source, target] of icons) {
  copyFileSync(new URL(`../moko-assets/brand/${source}`, import.meta.url), new URL(`../${target}`, import.meta.url));
}
