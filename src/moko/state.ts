import manifest from "../../moko-assets/manifest.json";
import type { BotStateName } from "../core/layout";

export type MokoState = keyof typeof manifest.states;
export const mokoStates = manifest.states;
const events: Readonly<Record<string, MokoState | undefined>> = manifest.events as Record<string, MokoState>;
const notices: Readonly<Record<string, MokoState | undefined>> = manifest.notificationTypes as Record<string, MokoState>;

export interface MokoEvent {
  hook_event_name?: string;
  notification_type?: string;
  tool_name?: string;
  message?: string;
  error?: string;
}

export function mokoEventState(payload: MokoEvent): MokoState | undefined {
  const event = payload.hook_event_name ?? "";
  if ((event === "Notification" || event === "StopFailure") &&
      /rate[ _-]*limit|too many requests|limite d['’]/i.test(`${payload.error ?? ""} ${payload.message ?? ""}`)) {
    return "rate-limited";
  }
  if (event === "Notification") {
    const type = payload.notification_type ?? "";
    return (Object.hasOwn(notices, type) ? notices[type] : undefined)
      ?? (payload.message?.trimEnd().endsWith("?") ? "waiting-for-input" : undefined);
  }
  if (event === "PermissionRequest" && payload.tool_name === "AskUserQuestion") return "waiting-for-input";
  return Object.hasOwn(events, event) ? events[event] : undefined;
}

export interface MokoSession {
  key: string;
  seen: number;
  moko?: MokoState;
  mokoSince?: number;
}

export interface MokoGroup {
  state: MokoState;
  count: number;
  sprites: readonly MokoState[];
}

const RANK: Record<MokoState, number> = {
  "needs-approval": 0, error: 1, "waiting-for-input": 2, "rate-limited": 3,
  "on-hold": 4, starting: 5, working: 6, queued: 7, completed: 8,
  cancelled: 9, disconnected: 10, idle: 11, neutral: 12, "multiple-agents": 13,
};

export const MOKO_ATTENTION = new Set<MokoState>(["needs-approval", "error", "waiting-for-input", "rate-limited"]);
export const MOKO_TIMED_STATES: Partial<Record<MokoState, number>> = {
  starting: 1600, completed: 5200, cancelled: 3500, error: 15000,
  "rate-limited": 15000, disconnected: 3500, "waiting-for-input": 110000, "needs-approval": 110000,
};

export function mokoGroup(
  sessions: readonly MokoSession[],
  pending: { key: string; question: boolean } | null,
  paused: boolean,
  fallback: MokoState,
  now: number,
): MokoGroup {
  const active = sessions.flatMap(({ key, seen, moko, mokoSince }) => {
    if (key === pending?.key || !moko || now - seen >= 4 * 3600_000) return [];
    const duration = MOKO_TIMED_STATES[moko];
    if (duration && now - (mokoSince ?? seen) >= duration) return [];
    return [{ state: moko, seen }];
  });
  active.sort((a, b) => RANK[a.state] - RANK[b.state] || b.seen - a.seen);
  const pendingState = pending ? (pending.question ? "waiting-for-input" : "needs-approval") : null;
  const states: MokoState[] = pendingState ? [pendingState, ...active.map(({ state }) => state)] : active.map(({ state }) => state);
  const count = states.filter((state) => !["completed", "cancelled", "disconnected"].includes(state)).length;
  const leader = states[0] ?? fallback;
  const state = paused && !MOKO_ATTENTION.has(leader) ? "on-hold" : leader;
  const companions = states.slice(1)
    .filter((value) => !["completed", "cancelled", "disconnected"].includes(value))
    .map((value) => paused && !MOKO_ATTENTION.has(value) ? "on-hold" as const : value);
  return { state, count, sprites: count > 1 ? [state, ...companions.slice(0, 2)] : [state] };
}

const MOODS: Partial<Record<BotStateName, MokoState>> = {
  idle: "idle", thinking: "working", working: "working", searching: "working",
  approval: "needs-approval", question: "waiting-for-input", finished: "completed",
  error: "error", ratelimit: "rate-limited", sleeping: "on-hold", dizzy: "waiting-for-input",
};

export function mokoMood(mood: BotStateName): MokoState {
  return MOODS[mood] ?? "neutral";
}
