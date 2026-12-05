---
description: Build a project's piece in the project's work file (work-file= in the arguments, or the [SB] file), then run a compliance check
argument-hint: [Linear tickets and/or Figma links] [deck=<path to .pptx>] [build=<concept names>]
---

Redesign this project in the project's work file (work-file= in the arguments, or the [SB] file): $ARGUMENTS.

It runs in two stages so Sophia picks a concept before anything is built.

1. **Concepts.** Start one designer agent with `mode=redesign step=concepts`, the arguments, the work file, and any reference links or notes from the arguments. It reads the source, the brief, the client's rules and every reader note in `references/notes/`, writes the teardown and the concepts (by default A · System and B · Stretch, or the number and mix the brief asks for, up to four), draws a grey zone sketch of every side of each concept in Figma, checks the concepts differ enough, and recommends one. When the piece is a PowerPoint deck (`deck=` in the arguments, or the brief asks for a .pptx), say so in the prompt: the sketches become one rough slide per concept in a .pptx in `decks/`, by the rules in `collateral-standards/pptx.md`.
2. **Stop for Sophia's pick.** Always stop here, whatever the run mode. Take one `get_screenshot` of the sketch row at `maxDimension` 1000 and show it with each concept in a few lines (idea, signature recipe, front and back zones, focal moment) and the recommendation. Ask which concepts to build (one or more) and any changes to them. Don't start building until she answers. If she changes a concept, write the changed version in full; it's what the builder gets.
3. **Build the picked concepts at once.** Start one designer agent per picked concept, all in a single message so they run at the same time, each with `mode=redesign step=build concept=<name>`, the arguments, the work file, its concept's full text and placement as written in stage 1 (with Sophia's changes), and the same deck note if it's a deck.
4. **Check them together, once** (only when more than one was built). When all are back, take one `get_screenshot` of each direction's section at `maxDimension` 400, one after the other (for decks, Read the first two or three slide PNGs each designer rendered), and run the designer's "Between directions" check (two of: headline position and size, layout zones, focal object, color proportion). If two came out too alike, send the one that fits its concept least back to its agent (SendMessage) with what to change; don't rebuild both.
5. **Compliance.** Run compliance on every built direction at once: one compliance-reviewer agent per direction, all started together in a single message. Give each one its own frames (or its own .pptx) to judge, plus the links or paths to the other directions for the cross-set checks.
6. **Hand-off.** Show the teardown, the built directions with frame names, your recommendation if more than one was built, the compliance reports, and the alignment note. Ask Sophia which direction to take forward, if more than one.

**Resuming.** If the arguments name concepts from an earlier concepts stage (`build=<concept names>`), skip stages 1–2: read those concepts from their note cards beside the sketches in the work file (`get_metadata` and `get_design_context` on the `-sketch` frames' notes), confirm them with Sophia in one line, and go to stage 3.
