// Settings → General → Updates: Moko's own (src-tauri/src/updates.rs). "Check
// now" asks the latest release; a switch makes it once a day, off by default
// (the network only reaches what the user turned on). A newer version installs
// only on "Install and restart"; a .deb or .rpm, which can't replace itself,
// gets links to the packages.

import { Bridge, onEvent, type UpdateStatus } from "../core/bridge";
import { downloadUrl } from "../core/downloads";
import { toggle } from "../hub/ui";
import { t } from "../i18n/i18n";
import { clear, h } from "../views/dom";

const NOTES = downloadUrl("release-notes.md");

export interface UpdatePrefs {
  /** Once a day, on its own. */
  auto: boolean;
  setAuto(on: boolean): void;
}

/** What the last check or install says, under the buttons. */
export function updateLine(s: UpdateStatus): string {
  if (!s.ready) return t("This build can't update itself: new versions are on the website.");
  if (s.busy && s.progress != null) return t("Downloading… {percent}%", { percent: Math.round(s.progress * 100) });
  if (s.busy) return t("Checking…");
  if (s.error) return t("Something went wrong: {error}", { error: s.error });
  if (s.available) return t("Moko {version} is out.", { version: s.available });
  if (s.checkedAt > 0) return t("Moko is up to date.");
  return "";
}

export function updatesSection(prefs: UpdatePrefs): HTMLElement {
  const body = h("div", { style: "display:flex;flex-direction:column;gap:12px" });
  const section = h("section", {}, h("h2", {}, h("span", { text: t("Updates") })), body);

  const current = h("span");
  const check = h("button", { text: t("Check now") }) as HTMLButtonElement;
  check.addEventListener("click", () => {
    void Bridge.updateCheck().then((s) => {
      if (s) show(s);
    });
  });
  const line = h("div", { class: "hint" });
  const install = h("button", { class: "primary", text: t("Install and restart") }) as HTMLButtonElement;
  install.addEventListener("click", () => void Bridge.updateInstall());
  const manual = h("span");
  const windows = navigator.userAgent.includes("Windows");
  const packages = windows
    ? [["Moko-Windows-setup.exe", ""]]
    : [["Moko-Linux-amd64.deb", " .deb"], ["Moko-Linux-x86_64.rpm", " .rpm"], ["Moko-Linux-x86_64.AppImage", " AppImage"]];
  for (const [file, suffix] of packages) {
    const url = downloadUrl(file);
    if (url) manual.append(h("button", { text: t("Download") + suffix, onclick: () => void Bridge.openUrl(url) }));
  }
  const notes = h("button", { text: t("What's new") });
  notes.addEventListener("click", () => { if (NOTES) void Bridge.openUrl(NOTES); });
  notes.hidden = !NOTES;
  const offer = h("div", { class: "row" }, install, manual, notes);

  function show(s: UpdateStatus) {
    current.textContent = s.current;
    check.disabled = s.busy || !s.ready;
    line.textContent = updateLine(s);
    line.style.display = line.textContent ? "" : "none";
    const autoInstall = Boolean(s.ready && s.available && s.canInstall);
    install.hidden = !autoInstall;
    manual.hidden = autoInstall || manual.childElementCount === 0;
    offer.style.display = autoInstall || !manual.hidden || NOTES ? "" : "none";
    install.disabled = s.busy;
  }

  clear(body);
  install.hidden = true;
  manual.hidden = manual.childElementCount === 0;
  body.append(
    h("div", { class: "row" }, h("label", { text: t("Version") }), current, check),
    line,
    offer,
    h("div", { class: "row" },
      h("label", { text: t("Check for updates automatically") }),
      toggle(prefs.auto, prefs.setAuto),
    ),
    h("div", {
      class: "hint",
      text: t("Once a day, Moko asks its update server whether a newer version is out. Nothing else is sent, and nothing installs without your click."),
    }),
  );
  void onEvent<UpdateStatus>("update-status", show);
  void Bridge.updateStatus().then((s) => {
    if (s) show(s);
  });
  return section;
}
