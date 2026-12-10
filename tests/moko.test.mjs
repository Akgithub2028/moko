import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mokoEventState, mokoGroup, mokoStates } from "../src/moko/state.ts";
import { SessionStore } from "../src/core/sessions.ts";

const now = 200_000;
const group = (sessions, pending = null, paused = false) => mokoGroup(sessions, pending, paused, "idle", now);
const row = (key, moko, age = 0) => ({ key, moko, seen: now - age });

test("normalized hooks and typed notifications map to Moko's artwork", () => {
  const fixtures = [
    [{ hook_event_name: "SessionStart" }, "starting"],
    [{ hook_event_name: "PreToolUse" }, "working"],
    [{ hook_event_name: "PermissionRequest" }, "needs-approval"],
    [{ hook_event_name: "PermissionRequest", tool_name: "AskUserQuestion" }, "waiting-for-input"],
    [{ hook_event_name: "Notification", notification_type: "idle_prompt" }, "waiting-for-input"],
    [{ hook_event_name: "StopFailure", error: "rate_limit" }, "rate-limited"],
    [{ hook_event_name: "StopFailure" }, "error"],
    [{ hook_event_name: "Stop" }, "completed"],
    [{ hook_event_name: "Interrupt" }, "cancelled"],
    [{ hook_event_name: "SessionEnd" }, "disconnected"],
    [{ hook_event_name: "Notification", message: "Background message" }, undefined],
  ];
  for (const [payload, expected] of fixtures) assert.equal(mokoEventState(payload), expected);
});

test("attention wins over noisy sessions and visual overflow retains the real count", () => {
  const sessions = Array.from({ length: 17 }, (_, i) => row(String(i), "working"));
  sessions.push(row("error", "error"), row("input", "waiting-for-input"), row("approval", "needs-approval"));
  assert.deepEqual(group(sessions), {
    state: "needs-approval", count: 20, sprites: ["needs-approval", "error", "waiting-for-input"],
  });
  assert.equal(group(sessions, { key: "input", question: true }).state, "waiting-for-input");
  assert.equal(group(sessions.slice(0, 2), null, true).state, "on-hold");
  assert.equal(group([row("old", "completed", 5200)]).state, "idle");
  assert.equal(group([row("done", "completed")]).count, 0);
});

test("notification deduplication is per session and resets on a new turn", () => {
  const store = new SessionStore();
  const event = { pillId: "agent_codex", sessionId: "one", project: "", cwd: "", agent: "Codex", color: "#fff" };
  store.observe({ ...event, event: "Stop", notice: "same", moko: "completed", now });
  assert.ok(store.isRepeatedNotice("agent_codex:one", "same", now + 100));
  assert.equal(store.isRepeatedNotice("agent_codex:other", "same", now + 100), false);
  store.observe({ ...event, event: "UserPromptSubmit", moko: "working", now: now + 200 });
  assert.equal(store.isRepeatedNotice("agent_codex:one", "same", now + 300), false);
  store.observe({ ...event, event: "SessionEnd", moko: "disconnected", now: now + 400 });
  assert.equal(store.rows(null, now + 400).length, 0);
  assert.equal(group(store.list).state, "disconnected");
});

test("every state resolves to its supplied SVG, PNGs and optional WebP", () => {
  assert.equal(Object.keys(mokoStates).length, 14);
  for (const state of Object.values(mokoStates)) {
    for (const asset of [state.svg, ...Object.values(state.png), state.animation].filter(Boolean)) {
      assert.ok(readFileSync(new URL(`../moko-assets/${asset}`, import.meta.url)).length > 0, asset);
    }
  }
});
