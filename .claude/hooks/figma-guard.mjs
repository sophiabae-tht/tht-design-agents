// Decides whether a Figma write can run without asking, by the file it targets.
// Sophia's rule (2026-12-02): edits in the [SB] Assets / Experimentations file run freely.
// Agents (subagents) are refused outside [SB], because their prompts are hidden from Sophia.
// In the main session every other file asks first, and the official Marketing Collateral file and the Design Library
// always ask. Anything unexpected (no file key, bad input) also asks, so a failure never skips a prompt.

const SB_FILE = "6VodVZKdmJr5Q8kmJ7RKeO"; // [SB] Assets / Experimentations
const NAMED = {
  "2dFbNm21bGRwSmNunVKZAu": "the official Marketing Collateral file",
  "2qInscNwKFev5GvfLGyI0d": "the Design Library",
};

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
  const key = String(h.tool_input?.fileKey ?? "").trim();
  if (key === SB_FILE) {
    decide("allow", "Edit in the [SB] Assets / Experimentations file: runs without asking.");
  } else if (h.agent_id) {
    // A background agent's approval prompt never shows in the main chat, so Sophia can't see it.
    // Refuse with a way forward instead of waiting on a prompt nobody can find.
    const where = NAMED[key] ?? (key ? `Figma file ${key}` : "a Figma file other than [SB]");
    decide(
      "deny",
      `Agents can't run use_figma or upload_assets on ${where}: the approval prompt would be hidden from Sophia. ` +
        "To read it, use get_metadata, get_design_context, get_screenshot or get_variable_defs (no approval needed). " +
        "If it truly needs an edit there, stop and hand back to the main session saying what and why; the main session asks Sophia.",
    );
  } else if (NAMED[key]) {
    decide("ask", `This edits ${NAMED[key]}. Sophia approves every edit there.`);
  } else {
    decide("ask", key ? `This edits Figma file ${key}, which isn't the [SB] file.` : "No Figma file named, so this asks first.");
  }
} catch {
  decide("ask", "Couldn't read which Figma file this edits, so it asks first.");
}
