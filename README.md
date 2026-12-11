<div align="center">

# Moko

**A little orange mushroom at the top of your screen. It watches your AI coding agents, asks before anything runs, and looks after the small things of your day.**

**[Changelog](CHANGELOG.md)**

</div>

Moko lives in a small island at the top of your screen, on Windows and Linux. It
shows what Claude Code, Codex and your other agents are doing, puts their
permission requests and questions in front of you, and gets out of the way the
rest of the time. Around that it keeps your timers, your clipboard and your
dropped files, takes your dictation, notes your calls, answers « OK Moko », and
paints your desktop with a sky that follows the real sun.

You don't need to code to use it. Moko has no telemetry and no account, and
can run entirely on your own computer.

## Contents

- [Highlights](#highlights)
- [See it](#see-it)
- [Install](#install)
- [Getting started](#getting-started)
- [Features](#features)
- [Supported agents](#supported-agents)
- [Run everything on your computer](#run-everything-on-your-computer)
- [Privacy and security](#privacy-and-security)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [How it works](#how-it-works)
- [Development](#development)
- [Release candidates](#release-candidates)
- [Credits](#credits)
- [License](#license)

## Highlights

- **One place for every agent.** Claude Code, Codex, Cursor, Gemini CLI, Copilot
  CLI and more, each session live in the island with its steps and its diffs.
- **Nothing runs without you.** Allow, Deny and answer questions from the
  island. If Moko is not running, the agent asks in its own terminal.
  **Don't ask again** remembers your answer for one agent in one project.
- **Useful when you are not coding.** Timers, clipboard history, a file shelf,
  quick settings, a calendar and the weather.
- **Voice that stays on your computer.** Hold a key to dictate anywhere, say
  « OK Moko », record a call and get its summary and to-dos.
- **Local-first.** Chat, voice and summaries can all run on a local model.
- **Made in code.** The character, the icon, the skies and the 29 sounds are
  all generated from source in this repository.

## See it

- **Your agents, live.** Every step a session reads, edits and runs, with the diff one click away.
- **Nothing runs without you.** Permission requests open the island with Deny and Allow.
- **Answer from anywhere.** Claude Code's questions show their options right in the island.
- **Your spending.** A Finance pill on two plain files you own, with « OK Moko, I spent 12 euros on lunch ».

The landing page runs the real island
in demo mode, with forest ambience that follows Moko's mood. The app has the same demo:
**Settings → General → Try demo mode**.

## Install

When the desktop release is available, the landing page will link directly to
the public installer files. Open the downloaded installer or Linux package
to install Moko.

| System | Package |
|---|---|
| Windows 10 and 11 | `Moko-Windows-setup.exe` or `Moko-Windows.msi` |
| Debian, Ubuntu 22.04+ | `Moko-Linux-amd64.deb` |
| Fedora | `Moko-Linux-x86_64.rpm` |
| Any other Linux | `Moko-Linux-x86_64.AppImage` |

Linux builds run on X11 and Wayland.

```sh
sudo apt install ./Moko-Linux-amd64.deb
```

**Windows warns you the first time.** The installer is not code-signed yet, so
SmartScreen does not know the publisher. Click **More info**, then **Run
anyway**.

**Check a download.** Each release carries a `SHA256SUMS` file:

```sh
sha256sum -c --ignore-missing SHA256SUMS
```

**Updates.** On Windows and with the AppImage, Moko can update itself: the
check is opt-in, updates are signed, and one installs only when you click. With
the `.deb` or `.rpm`, Moko tells you a new version is out and you install it
from the public download host.

## Getting started

1. Start Moko. The first time, the Moko window walks you through seven short
   steps: language, the tool you code with, how the island opens, the everyday
   tools, dictation, the pills and the sky.
2. Connect your agent: **Settings → Claude Code → Install hooks…**. You see the
   exact change to `~/.claude/settings.json` and where its dated backup goes,
   and nothing is written until you click. The other agents have the same page.
3. Start a session in your agent as usual. It shows up in the island.

Not coding? Pick **None** as the main tool (Island → Active pills → Main tool)
and the island is yours for the rest.

## Features

### Agents

- Sessions from Claude Code, Codex, Cursor, Gemini CLI, Copilot CLI,
  Antigravity, OpenCode, Amp, Hermes and Muse Code, and Claude Code sessions
  from the Claude desktop app.
- **Allow / Deny, questions and live diffs** in the island.
- **Every session in one list**: who needs you, who works, who is done, a row
  each with what it was asked and what it is doing, and Allow / Deny on the row.
- Moko does a happy little jump when a session finishes, and a weekly recap
  sums up the work.
- **Don't ask again** on a permission card: Moko then allows the same kind of
  request from that agent in that project at once, and says so on the session.
  A command word for word, or its first words when the agent suggests them
  (`npm test …`); a website for fetches; one MCP tool; file edits inside the
  project. The rules are listed in **Settings → Agents**, each with **Remove**.
- Moko never allows anything on its own: only what you clicked, or what a rule
  you made covers. See [Supported agents](#supported-agents).

### Everyday tools

Each with its own icon in the island's header, for everyone:

- **Timers and reminders.** Type "25m tea" or "18:30 call mum". Repeating
  reminders, Snooze, and Focus rounds (25 minutes, 5 of break).
- **Clipboard history**, off until you turn it on. Text, links, pictures and
  files; links lose their trackers, colours show HEX, RGB and HSL, sums show
  their result. What password managers copy is never kept.
- **Shelf.** Files you drop on Moko wait there a week, to ask about or drag
  into any app.
- **Controls.** Volume and output device, brightness, network, VPN, Bluetooth,
  power mode, night light, dark style, do not disturb, battery, keep awake,
  screenshot, lock and a power menu, plus your pinned apps.
- **Calendar.** The month with your events, and world clocks.
- **Weather** from Open-Meteo, free and without an account, with rain alerts.

**Today** gathers them in tiles: the week, the weather, the timer on its ring,
your agents, what comes next, what waits on the shelf.

What matters shows in the folded island in place of the clock: a timer counting
down, "Mic off", rain coming, the line of the song playing.

### Voice

- **Flow dictation.** Hold **Right Ctrl** anywhere, speak, let go: your words
  are pasted where you type. Offline, with
  [Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3).
- **« OK Moko ».** Say it, then ask: your next meetings, a timer, the weather,
  the music, what was decided in a call, "I spent 250 lira on groceries". It
  can answer out loud with a voice made on your computer (Kitten or Kokoro).
- **Notetaker.** Record a call (your microphone and what your PC plays) and get
  the transcript, a summary and the to-dos. Meetings from your calendar get a
  card with **Join** and **Take notes** a few minutes ahead.
- **Answers during a call.** Press **Ctrl+Alt+K** while the Notetaker records:
  Moko finds the last question put to you and suggests an answer on a card,
  from the call so far, your company folder and earlier calls.

### Chat and integrations

- **Chat** with Claude, OpenAI, Google AI, OpenRouter or a local model.
- **Pills**, each with its own coloured icon: GitHub, Vercel, Stripe,
  n8n, Resend, Notion, Cal.com, Gmail, Calendar, Spotify, YouTube Music,
  Finance, System (CPU, memory, disk, temperature) and Alerts (Grafana,
  Alertmanager, Uptime Kuma, Zabbix).
- **Notifications in the island.** New mail in Gmail, and what websites in
  Chrome, Edge or Brave notify (WhatsApp, Calendar, Slack…) through the
  [Moko for Chrome](extension/) extension, instead of the browser's popups.
- **Music** with timed lyrics, from any player on Linux.

### Sky, wallpapers and lock screen

Skies drawn in code and lit by the real sun where you are, with the weather
following Moko's mood: clear while he works, golden when he waits for you, a
storm on errors, stars when he sleeps. Live on your desktop, behind your icons
(it pauses when a window or a game covers it); a calm still picture on your
lock screen.

Or free photos from NASA (public domain) and Wikimedia Commons, credited. There
is also a flip-clock screensaver. All of it is off until you turn it on, with
one click to restore your own wallpaper and lock screen.

### Games

Five games for a break between two tasks: **chess**, **international
draughts** and a **maze**, played against five cloud rivals, each
with his own face, sky and way of playing, plus the **Clouds** sliding puzzle
and **Constellations**. They open in the Moko window or in a window of their
own.

### The Moko window

Pitch black or white, in five places: **Today**, **Island**, **Voice**, **Sky**
and **Preferences**. The interface is in 10 languages: English, 简体中文,
हिन्दी, Español, العربية, Français, বাংলা, Português (Brasil), Русский and
Bahasa Indonesia.

## Supported agents

| Agent | Installs | Permissions |
|---|---|---|
| Claude Code | `~/.claude/settings.json` | Allow / Deny and questions in the island |
| Codex | `~/.codex/hooks.json` (then trust the hooks once with `/hooks`) | Allow / Deny in the island |
| GitHub Copilot CLI | `~/.copilot/hooks/moko.json` | Allow / Deny in the island |
| Muse Code | `~/.config/muse/settings.json` | Allow / Deny in the island |
| Gemini CLI | `~/.gemini/settings.json` | asked in Gemini CLI |
| Antigravity | `~/.gemini/config/hooks.json` | asked in Antigravity |
| Cursor Agent | `~/.cursor/hooks.json` | asked in Cursor |
| Claude desktop app | nothing: its Claude Code sessions are recognised | asked in the app |
| OpenCode · Amp · Hermes | a small plugin, installed from Settings | asked in the tool |
| Anything else | run `moko-hook --agent <name> [<Event>]` from your tool's hooks | asked in the tool |

Paths are under your home folder, on Windows too. Every install makes a dated
backup, merges only Moko's entries, shows you the diff and writes only after
you confirm.

## Run everything on your computer

Moko's chat, « OK Moko », dictation clean-up and call summaries can all run on a
local model, with no key and nothing sent anywhere. With
[Ollama](https://ollama.com), natively or in Docker:

```sh
docker run -d --name ollama --gpus all -p 11434:11434 -v ollama-models:/root/.ollama --restart unless-stopped ollama/ollama
docker exec ollama ollama pull qwen3.5:9b
```

Then **Settings → Chat**: connect Ollama, pick the model, and set **Moko's
brain** to *Local model*. `qwen3.5:9b` (6.6 GB) runs well on an 8 GB graphics
card; on less, try `qwen3.5:4b`.

For « OK Moko » to answer out loud on your computer too, pick **Kitten** in
**Settings → OK Moko → Answers** and download it (about 63 MB, English only).

## Privacy and security

- **No telemetry, no account.** Moko talks only to the services you connect.
- **Keys stay in the OS keychain**: Windows Credential Manager or the Linux
  Secret Service, never on disk.
- **Your voice never leaves the computer.** Only text goes to the AI providers
  you choose, and with a local model nothing goes anywhere.
- **You choose what Claude may read.** With Claude, « OK Moko » reads only what
  you allow in **Settings → Chat → Moko's brain**: your calendar and your call
  notes (their summaries, never what was said), and your spending only once
  you turn it on.
- **Nothing is approved or sent without your click.** No permission, no email.
  A click on **Don't ask again** is the one that stands for later ones: it
  makes a rule you can read and remove in Settings → Agents, kept in a file on
  your computer, and the island tells you each time a rule answers.
- **Agents are never blocked.** If Moko does not answer, `moko-hook` exits at
  once and the agent asks in its own terminal.
- **Hide from screen sharing** (Windows) keeps your sessions, mail and notes
  out of shared screens and recordings.

## Keyboard shortcuts

| Keys | Does |
|---|---|
| Hold **Right Ctrl** | Dictate, pasted where you type |
| **Ctrl+Alt+U** | Mute or unmute every microphone |
| **Ctrl+Alt+V** | Clipboard history (once turned on) |
| **Ctrl+Alt+K** | Suggest an answer during a call |

All of them, and the rest, can be changed in the Moko window under Shortcuts.

## How it works

```
 Claude Code, Codex, Cursor…          Chrome, Edge, Brave
        │ hooks                               │ native messaging
        ▼                                     ▼
    moko-hook  ── named pipe / Unix socket ──▶  Moko (Tauri 2)
   (tiny relay)     only your own user          Rust backend + TypeScript front end
```

Agents reach Moko through `moko-hook`, a small relay their hooks call, over a
named pipe (Windows) or a Unix socket (Linux) that only your own user can use.
The app is [Tauri 2](https://tauri.app): a Rust backend and a TypeScript front
end with no framework. It uses no CPU while the island is hidden.

| Path | What is there |
|---|---|
| `src/` | The front end. `moko/` is the mascot, `island/` and `pill/` the island, `tools/`, `play/` (games), `sky/` (the sky renderer), `hub/` (the Moko window) |
| `src-tauri/` | The Rust backend: windows, the pipe, AI providers, pollers, dictation (`flow/`), notes, « OK Moko » (`voice/`), wallpaper |
| `hook/` | `moko-hook`, the relay every agent's hooks call |
| `extension/` | Moko for Chrome |
| `src/i18n/` | Every interface string, in 10 languages |
| `scripts/` | Icon syncing, sound generation, and release packaging |
| `site/` | The woodland landing page |
| `dev/` | Preview pages for development, not shipped |
| `tests/` | The front end's tests |

## Development

You need [Node 22.18+](https://nodejs.org) and [Rust](https://rustup.rs).

- **Windows:** the Visual Studio Build Tools with "Desktop development with C++".
- **Debian and Ubuntu:**

  ```sh
  sudo apt install libwebkit2gtk-4.1-dev libssl-dev libayatana-appindicator3-dev \
    librsvg2-dev libxdo-dev libasound2-dev libpulse-dev libdbus-1-dev \
    libgtk-layer-shell-dev
  ```

```sh
npm install
cargo build --release -p moko-hook   # the app bundles the relay
npm run tauri dev                    # live-reloading development build
npm run pack                         # installers into release/
```

```sh
npm test && npx tsc --noEmit && cargo test --workspace   # all the tests
npm run icons    # copies the packaged icons from moko-assets/brand/
npm run sounds   # re-synthesizes the 29 sounds from scripts/gen-sounds.mjs
npm run site:dev # the website (site/); site:build writes site-dist/
```

`npx vite` serves the front end in a browser: `demo.html` plays the demo, and
`dev/` has preview pages (`cloud-preview.html`, `sky-preview.html`…).

## Release candidates

Push an `rc/` branch to start the **Release candidate** workflow, or run it
manually from Actions once the workflow is on the default branch. It tests
and builds Windows x64 and Linux x86-64 and stores the installers, browser
extension ZIP, checksums, and release notes as private Actions artifacts.
The version in `src-tauri/tauri.conf.json` must have a matching section in
[CHANGELOG.md](CHANGELOG.md).

The public download repository is `moko-releases`. It contains release assets
only. The source and candidate artifacts stay in the private repository.
After creating the public repository, set `MOKO_DOWNLOAD_BASE_URL` in the
private repository to `https://github.com/<owner>/moko-releases/releases/`
and rebuild. Leave this variable unset for private candidates. For signed updates,
configure the `TAURI_SIGNING_PRIVATE_KEY` secret and matching
`TAURI_UPDATER_PUBLIC_KEY` variable, then run the workflow manually with
**sign_updates** enabled.

The combined `moko-downloads` artifact contains versioned files under
`v<version>/` and stable download names under `latest/`. Use
`scripts/draft-release.mjs` to attach both sets to a draft on the public
downloads repository, for example
`node scripts/draft-release.mjs <owner>/moko-releases downloads`. Review and
publish the draft after testing. Signed builds use `latest.json` from the same release.

Once the release is public, set the same `MOKO_DOWNLOAD_BASE_URL` in the
Vercel project's Production environment. The next production build generates
direct download links for the version in `src-tauri/tauri.conf.json`.
With the variable unset, the site shows release status and the browser demo link.

## Internal development

- Run the TypeScript and Rust tests before merging.
- Put new interface strings in `src/i18n/` in all 10 languages.
- Add user-facing changes to [CHANGELOG.md](CHANGELOG.md).
- Follow the project's rules in [CLAUDE.md](CLAUDE.md).

## Credits

See [LICENSE](LICENSE) for the retained Moko, Ciel, and Coucou copyright and MIT notices.

Speech recognition uses NVIDIA's Parakeet through
[sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). Weather comes from
[Open-Meteo](https://open-meteo.com), lyrics from [lrclib.net](https://lrclib.net).
Space photos come from NASA, other photos from Wikimedia Commons, each with its
own credit.

## Local mascot preview

Run `npm run site:dev` and open `http://localhost:5180/dev/moko-preview.html`.
The preview exercises all mascot states, parallel counts, event priority and
your system's reduced-motion setting.

## License

Moko is developed in a private repository. The [MIT notices](LICENSE) for the
code from Moko, Ciel, and Coucou are retained and bundled with the downloads.
