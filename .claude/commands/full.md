---
description: Run every pipeline step for a project, whatever steps are chosen for it, stopping wherever Sophia has to decide
argument-hint: [Linear tickets and/or Figma links] [from <step>] [to <step>] [adapt formats] [work-file=<Figma link>]
---

Read `.claude/commands/pipeline.md` and follow it exactly for this project, with one difference: run every step (intake, build, compliance, feedback, revise, adapter, exporter, marketer, librarian), whatever steps are chosen for the project on the dashboard. Still run the lookup, but only for the project's run mode (acceptEdits or auto); ignore its `steps`. Every stop for Sophia and every approval inside a step still applies.

Project: $ARGUMENTS
