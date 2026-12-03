// Keeps every Notion, Linear and Slack write in front of Sophia.
// Sophia's rule (2026-12-03): write tools must always be visible to her.
// A subagent's approval prompt is hidden from her, so subagents are refused and told to hand the draft back;
// the main session then asks her and makes the write. In the main session every write asks,
// whatever the permission lists say. Anything unexpected also asks, so a failure never skips a prompt.
// settings.json limits which tools reach this hook; deny rules there still win.

function decide(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: decision, permissionDecisionReason: reason },
    }),
  );
}

let raw = "";
try {
  for await (const chunk of process.stdin) raw += chunk;
  const h = JSON.parse(raw || "{}");
  const tool = String(h.tool_name ?? "").split("__").pop() || "a write tool";
  if (h.agent_id) {
    decide(
      "deny",
      `Agents can't run ${tool}: the approval prompt would be hidden from Sophia. ` +
        "Put the exact draft (page and fields, or comment text, and where it goes) in your hand-off and stop. " +
        "The main session shows it to Sophia, asks, and makes the write.",
    );
  } else {
    decide("ask", `${tool} writes to Notion, Linear or Slack. Sophia approves every write.`);
  }
} catch {
  decide("ask", "Couldn't read this write request, so it asks first.");
}
