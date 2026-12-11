// Turn the private CI build into the directory layout served by the download host.
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { latestJson } from "./latest-json.mjs";

const [input = "release", output = "downloads"] = process.argv.slice(2);
const { version } = JSON.parse(await readFile("src-tauri/tauri.conf.json", "utf8"));
const latest = join(output, "latest");
const versioned = join(output, `v${version}`);
const packages = [
  "Moko-Windows-setup.exe",
  "Moko-Windows.msi",
  "Moko-Linux-x86_64.AppImage",
  "Moko-Linux-amd64.deb",
  "Moko-Linux-x86_64.rpm",
  "Moko-for-Chrome.zip",
];
const updaterPackages = new Set(packages.slice(0, 3));
const signed = process.env.MOKO_SIGN_UPDATES === "true";
const sigs = {};

await Promise.all([mkdir(latest, { recursive: true }), mkdir(versioned, { recursive: true })]);
for (const filename of packages) {
  const name = filename.replace(/^Moko-(Windows|Linux|for-Chrome)/, `Moko-$1-${version}`);
  await copyFile(join(input, name), join(versioned, name));
  await copyFile(join(input, name), join(latest, filename));
  if (signed && updaterPackages.has(filename)) {
    const signature = `${name}.sig`;
    sigs[signature] = (await readFile(join(input, signature), "utf8")).trim();
    if (!sigs[signature]) throw new Error(`Empty updater signature for ${name}`);
    await copyFile(join(input, signature), join(versioned, signature));
  }
}

const changelog = await readFile("CHANGELOG.md", "utf8");
const notes = changelog.split(/^## \[/m).slice(1).find((section) => section.startsWith(`${version}]`));
if (!notes) throw new Error(`Missing CHANGELOG.md section for ${version}`);
const releaseNotes = `# Moko ${version}\n\n${notes.slice(notes.indexOf("\n") + 1).trim()}\n`;
const license = await readFile("LICENSE");
for (const [dir, isLatest] of [[latest, true], [versioned, false]]) {
  await writeFile(join(dir, "LICENSE"), license);
  await writeFile(join(dir, "release-notes.md"), releaseNotes);
  const checksums = [];
  for (const filename of packages) {
    const name = isLatest ? filename : filename.replace(/^Moko-(Windows|Linux|for-Chrome)/, `Moko-$1-${version}`);
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(join(dir, name))) hash.update(chunk);
    checksums.push(`${hash.digest("hex")}  ${name}`);
  }
  await writeFile(join(dir, "SHA256SUMS"), checksums.join("\n") + "\n");
}

if (signed) {
  const manifest = latestJson({ version, notes: releaseNotes, date: new Date().toISOString(), sigs });
  await writeFile(join(latest, "latest.json"), JSON.stringify(manifest, null, 2) + "\n");
}
