// Prepare the public downloads release for review. Never publishes the draft.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { downloadBase, versionDownloadBase } from "./download-base.mjs";

const [repo, downloads = "downloads"] = process.argv.slice(2);
if (!repo) throw new Error("Usage: node scripts/draft-release.mjs <public-downloads-repo> [artifact directory]");
const base = downloadBase(`https://github.com/${repo}/releases/`);
const source = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf8" }).trim();
const sourceRepo = source.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/i)?.[1];
if (!sourceRepo || sourceRepo.toLowerCase() === repo.toLowerCase() || base.hostname !== "github.com") {
  throw new Error("Run from the source checkout and target a separate downloads repository.");
}
const visibility = execFileSync("gh", ["repo", "view", repo, "--json", "isPrivate", "--jq", ".isPrivate"], { encoding: "utf8" }).trim();
if (visibility !== "false") throw new Error("The downloads repository must be public.");

const { version } = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
const tag = `v${version}`;
const latest = join(downloads, "latest");
const versioned = join(downloads, tag);
const assets = readdirSync(latest)
  .filter((file) => /^Moko-/.test(file) || ["LICENSE", "SHA256SUMS", "latest.json", "release-notes.md"].includes(file))
  .map((file) => join(latest, file));
for (const name of readdirSync(versioned).filter((file) => /^Moko-/.test(file))) {
  assets.push(join(versioned, name));
}
const manifest = join(latest, "latest.json");
if (existsSync(manifest)) {
  const { platforms } = JSON.parse(readFileSync(manifest, "utf8"));
  const versionBase = versionDownloadBase(base, version).href;
  if (Object.values(platforms).some(({ url }) => !url.startsWith(versionBase))) {
    throw new Error("The updater manifest points at a different download destination.");
  }
}

const temp = mkdtempSync(join(tmpdir(), "moko-release-"));
try {
  const checksums = join(temp, `SHA256SUMS-${tag}`);
  copyFileSync(join(versioned, "SHA256SUMS"), checksums);
  assets.push(checksums);
  execFileSync("gh", [
    "release", "create", tag, "--repo", repo, "--draft", "--title", `Moko ${version}`,
    "--notes-file", join(latest, "release-notes.md"), ...assets,
  ], { stdio: "inherit" });
} finally {
  rmSync(temp, { recursive: true, force: true });
}
