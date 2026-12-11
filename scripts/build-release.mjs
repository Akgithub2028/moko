import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { downloadBase, latestDownloadBase } from "./download-base.mjs";

const base = downloadBase();
const publicKey = process.env.TAURI_UPDATER_PUBLIC_KEY;
const privateKey = process.env.TAURI_SIGNING_PRIVATE_KEY;
if (Boolean(publicKey) !== Boolean(privateKey) || (publicKey && !base)) {
  throw new Error("Signed updates require both updater keys and MOKO_DOWNLOAD_BASE_URL.");
}

const latest = base && latestDownloadBase(base);
const env = { ...process.env, VITE_MOKO_DOWNLOAD_URL: latest?.href ?? "" };
const args = ["node_modules/@tauri-apps/cli/tauri.js", "build"];
if (publicKey) {
  args.push("--config", JSON.stringify({
    bundle: { createUpdaterArtifacts: true },
    plugins: { updater: { pubkey: publicKey, endpoints: [new URL("latest.json", latest).href] } },
  }));
}

const cwd = fileURLToPath(new URL("../", import.meta.url));
function run(args) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(args);
run(["scripts/pack.mjs"]);
