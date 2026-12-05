---
description: Run the steps chosen for a project in one go, stopping wherever Sophia has to decide
argument-hint: [Linear tickets and/or Figma links] [from <step>] [to <step>] [adapt formats] [work-file=<Figma link>]
---

Run this project's pipeline in order, in this session, using the same agents the single-step commands use: $ARGUMENTS

## Which steps and which mode

Sophia chooses which steps each project uses, and its run mode, on its dashboard page. Before anything else, look them up:

```
node scripts/project-steps.mjs <the links from the arguments>
```

It prints one line of JSON: `{"project", "name", "steps": [...], "all", "runMode"}`. Run only the steps in `steps`, in the order below, and say at the start which steps are left out for this project and which run mode applies. If it prints `{"error": ...}`, tell Sophia what it says and ask whether to run every step or which ones, and in which mode. Don't guess.

`/full` follows these same instructions but runs every step, whatever is chosen. It still uses the lookup for the run mode.

## Run mode

- **acceptEdits** (the default, and what to use if the lookup gives no `runMode`): step by step. After each step, stop: summarize what the step did and what it found in a few lines, name the next step and its agent, and wait for Sophia's go-ahead in this session before starting it.
- **auto**: the run carries on from one step to the next by itself. Print the one-line step header and a one-line result for each step and keep going.

In both modes the run still stops at every stop listed under "Where the run stops for Sophia", and every approval inside a step is still asked for: any Figma write outside the [SB] file (always before any edit to the official Marketing Collateral file), Linear comments, Slack messages, Notion writes, and anything that leaves Thrive. Auto never means approving those on Sophia's behalf.

## Steps

| # | Step | What runs |
|---|---|---|
| 1 | intake | intake agent: brief and missing info |
| 2 | build | as in `/build`: one designer writes the concepts with zone sketches (mode=redesign `step=concepts`), Sophia picks, then one designer per picked concept builds at the same time (`step=build`), then one side-by-side check: redesign from the source, the brief and every reader note in `references/notes/`, in the project's work file (work-file= in the arguments, or the [SB] file) |
| 3 | compliance | compliance-reviewer on every built direction at once, one agent per direction |
| 4 | feedback | feedback agent: one change list from Figma, Linear and Slack |
| 5 | revise | designer (mode=revise, Agent tool effort set to medium) applies only the items Sophia approved, as the next version, then compliance-reviewer |
| 6 | adapter | adapter: sibling formats, then compliance-reviewer on every format at once, one agent per format |
| 7 | exporter | exporter: production check and files in `exports/` |
| 8 | marketer | marketer: Go or No-go with a fix list |
| 9 | librarian | librarian: Collateral Library update and hand-off ping draft |

Arguments in plain words: `from <step>` starts there (default: the first step), `to <step>` stops after that step (default: the last). Steps go by the names in the table; the old names (review, adapt, export, preflight, close) still mean the same steps. Both apply within the steps being run. Any other plain words are the formats for adapt, e.g. `postcard social`. The links and `work-file=` go to every step.

## How to run it

- Before each step, print one line counting only the steps being run, e.g. `Step 2 of 6 · Review`. Run the steps one at a time; never two at once. Inside a step, compliance checks run in parallel: start one compliance-reviewer per direction (or per format, after adapter) in a single message, give each its own frames plus the links to the others for the cross-set checks, and wait for all of them before showing the reports together.
- Each agent keeps every approval it already has. A go-ahead at a stop below, or going straight on past one, only moves the run to the next step. It never approves a Figma write outside the [SB] file, a Linear comment, a Notion write, a Slack message or anything leaving Thrive. Those are still asked for one by one. Agents never make Notion, Linear or Slack writes themselves: they hand back drafts, and you show each one to Sophia, ask, and make the write in this session.
- Never skip a step silently. If a step doesn't apply (no adapt formats wanted, for example), say so and why, then move on.
- If a step fails or a tool is unavailable, stop the run there. Don't work around it.

## Where the run stops for Sophia

Stop only where Sophia has something to decide. When a step leaves nothing for her, say so in one line and go straight on. When you do stop, show what she needs and wait for her answer in this session before going on.

1. **After intake.** Stop only if something that matters is missing or unclear: client, audience, required language, due date, or which frame to work on. Ask for it; don't build on guesses. If nothing is missing, print the brief in a few lines (job, audience, client rules that apply) and go on to the next step.
2. **Inside build, after the concepts.** Always stop, in either run mode: show the sketch row and the concepts with the recommendation, and ask which to build (one or more) and any changes. Build only what she picks.
3. **After review.** Always stop after a build: Sophia picks the direction. Show the built directions with frame names, your recommendation of one if more than one was built (each designer built one direction and can't compare them), and the compliance reports. If compliance failed or flagged something, recommend fixing it as a revision (a new version, never an overwrite). Ask which direction to take forward and whether to go on. Later steps (feedback, revise, adapter, exporter) work on the chosen direction only. When the run starts after build (`from feedback` or later), ask which direction if it isn't clear from the links.
4. **Feedback.** Feedback needs reviewers to have seen the new version. If there's no feedback on it yet, end the run here: say the project is waiting on reviewers and give the command to resume, e.g. `/pipeline DES-123 from feedback`. If there is feedback, show the change list and wait for Sophia to mark each item apply, skip or ask.
5. **Revise.** Apply only the items she marked apply. If none, say so and skip to the adapter step.
6. **Adapt.** Use the formats in the arguments. With none, show the adapter's recommendation and ask which, if any, to build. Skip if she wants none.
7. **Preflight.** On No-go, end the run with the fix list and the resume command (usually `from revise`). On Go, ask Sophia to send, print or publish it herself. Nothing is sent by the run.
8. **Close.** Run only after Sophia confirms the piece went out. Otherwise end the run with `from librarian` as the resume command.

## End of the run

Whether it finished or stopped, end with:

- **Run summary:** each step and its result (done, skipped and why, or where it stopped and why).
- **Resume:** the exact command to pick up from the next step, if anything is left.
- **Alignment note:** Brief, Client, System, Mission, as in CLAUDE.md.
