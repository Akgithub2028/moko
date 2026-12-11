import { fileName, fromEdit } from "../src/core/diff";
import { DEMO_PROJECT, EDIT_CLIENT, TEST_COMMAND } from "../src/demo/fixtures";

export type ApprovalPhase = "waiting" | "running" | "allowed" | "denied";

export function mountDiffPreview(preview: HTMLDetailsElement, onOpen: () => void) {
  const { file_path, old_string, new_string } = EDIT_CLIENT;
  const diff = fromEdit(old_string, new_string, file_path);
  const panel = preview.closest(".feature-preview")!;
  panel.querySelector("[data-demo-project]")!.textContent = DEMO_PROJECT;
  panel.querySelector("[data-diff-name]")!.textContent = fileName(diff.path);
  panel.querySelector("[data-diff-count]")!.textContent = `+${diff.added} −${diff.removed}`;

  const lines = diff.hunks.flatMap((hunk) => hunk.lines.map(({ kind, text }) => {
    const line = document.createElement("span");
    const prefix = { added: "+", removed: "−", context: " " }[kind];
    line.dataset.kind = kind;
    line.textContent = `${prefix} ${text}`;
    return line;
  }));
  preview.querySelector("[data-diff-lines]")!.replaceChildren(...lines);
  preview.addEventListener("toggle", () => {
    preview.querySelector("summary")!.textContent = preview.open ? "Hide diff" : "Show diff";
    if (preview.open) onOpen();
  });
}

export function mountApprovalPreview(
  panel: HTMLElement,
  sign: HTMLElement,
  onChange: (phase: ApprovalPhase) => void,
) {
  const status = panel.querySelector<HTMLElement>(".preview-status")!;
  const reset = panel.querySelector<HTMLButtonElement>("[data-reset-preview]")!;
  const panelButtons = [...panel.querySelectorAll<HTMLButtonElement>("[data-decision]")];
  const signButtons = sign.querySelectorAll<HTMLButtonElement>("[data-decision]");
  panel.querySelector("[data-demo-command]")!.textContent = TEST_COMMAND.command;
  let phase: ApprovalPhase = "waiting";

  function show(next: ApprovalPhase, message: string) {
    phase = next;
    panel.dataset.phase = next;
    status.textContent = message;
    for (const button of panelButtons) button.setAttribute("aria-disabled", String(phase !== "waiting"));
    reset.hidden = phase === "waiting" || phase === "running";
    onChange(phase);
  }

  for (const button of [...panelButtons, ...signButtons]) {
    button.addEventListener("click", () => {
      if (phase !== "waiting") return;
      const choice = button.dataset.decision;
      if (sign.contains(button)) {
        panelButtons.find((control) => control.dataset.decision === choice)?.focus({ preventScroll: true });
      }
      if (choice === "deny") {
        show("denied", "Denied. The laptop can take a little nap.");
        return;
      }
      show("running", "Allowed. Running the sample tests…");
      window.setTimeout(() => show("allowed", "All sample tests passed."), 1150);
    });
  }

  reset.addEventListener("click", () => {
    show("waiting", "Run the sample tests?");
    panelButtons[0].focus({ preventScroll: true });
  });

  return { get phase() { return phase; } };
}
