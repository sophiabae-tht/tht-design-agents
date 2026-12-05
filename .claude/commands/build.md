---
description: Build a project's piece in the project's work file (work-file= in the arguments, or the [SB] file), then run a compliance check
argument-hint: [Linear tickets and/or Figma links]
---

Redesign this project in the project's work file (work-file= in the arguments, or the [SB] file): $ARGUMENTS.

1. **Build both directions at once.** Start two designer agents in a single message so they run at the same time: one with `mode=redesign direction=system` (A · System) and one with `mode=redesign direction=stretch` (B · Stretch, proposed). Give each the same arguments, work file, and any reference links or notes from the arguments. Each reads the source, the brief, the client's rules and every reader note in `references/notes/`, then builds its own direction so it looks clearly new while keeping the copy and required language exact. If the brief asks for a different number or mix of directions, start one designer agent per direction the same way, saying which one it builds; if the directions can't be split cleanly, start one designer with `mode=redesign` and no `direction=`.
2. **Check both together, once.** When both are back, take one `get_screenshot` of each direction's section at `maxDimension` 400, one after the other, and run the designer's "Between directions" check (two of: headline position and size, layout zones, focal object, color proportion). If they're too alike, send the direction that fits its brief least back to its agent (SendMessage) with what to change; don't rebuild both.
3. **Compliance.** Run compliance on both directions at once: one compliance-reviewer agent per direction, all started together in a single message. Give each one its own frames to judge, plus the links to the other directions for the cross-set checks.
4. **Hand-off.** Show the System agent's teardown, both concepts, your recommendation of one direction and why, both compliance reports, and the alignment note. Ask Sophia which direction to take forward.
