---
description: Run the steps chosen for a project in one go, stopping wherever Sophia has to decide
argument-hint: [Linear tickets and/or Figma links] [from <step>] [to <step>] [adapt formats] [work-file=<Figma link>]
---

Run this project's pipeline in order, in this session, using the same agents the single-step commands use: $ARGUMENTS

## Which steps

Sophia chooses which steps each project uses on its dashboard page. Before anything else, look them up:

```
node scripts/project-steps.mjs <the links from the arguments>
```

It prints one line of JSON: `{"project", "name", "steps": [...], "all"}`. Run only the steps in `steps`, in the order below, and say at the start which steps are left out for this project. If it prints `{"error": ...}`, tell Sophia what it says and ask whether to run every step or which ones. Don't guess.

`/full` follows these same instructions but runs every step, whatever is chosen. Skip the lookup when the run is `/full`.

## Steps

| # | Step | What runs |
|---|---|---|
| 1 | intake | intake agent: brief and missing info |
| 2 | build | redesigner: new version in the project's work file (work-file= in the arguments, or the [SB] file) |
| 3 | review | compliance-reviewer on that version |
| 4 | feedback | feedback agent: one change list from Figma, Linear and Slack |
| 5 | revise | redesigner applies only the items Sophia approved, as the next version, then compliance-reviewer |
| 6 | adapt | adapter: sibling formats, then compliance-reviewer on each |
| 7 | export | exporter: production check and files in `exports/` |
| 8 | preflight | marketer: Go or No-go with a fix list |
| 9 | close | librarian: Collateral Library update and hand-off ping draft |

Arguments in plain words: `from <step>` starts there (default: the first step), `to <step>` stops after that step (default: the last). Both apply within the steps being run. Any other plain words are the formats for adapt, e.g. `postcard social`. The links and `work-file=` go to every step.

## How to run it

- Before each step, print one line counting only the steps being run, e.g. `Step 2 of 6 · Review`. Run the steps one at a time; never two at once.
- Each agent keeps every approval it already has. A go-ahead at a gate below only moves the run to the next step. It never approves a Figma write, a Linear comment, a Notion write, a Slack message or anything leaving Thrive. Those are still asked for one by one.
- Never skip a step silently. If a step doesn't apply (no adapt formats wanted, for example), say so and why, then move on.
- If a step fails or a tool is unavailable, stop the run there. Don't work around it.

## Where the run stops for Sophia

Stop at each of these that is in the run, show what she needs, and wait for her answer in this session before going on:

1. **After intake.** Show the brief and the missing info. If something that matters is missing (client, audience, required language, due date), ask for it. Don't build on guesses. Continue on her go-ahead.
2. **After review.** Show the build and compliance reports. If compliance fails, recommend fixing it as a revision (a new version, never an overwrite) and ask whether to go on.
3. **Feedback.** Feedback needs reviewers to have seen the new version. If there's no feedback on it yet, end the run here: say the project is waiting on reviewers and give the command to resume, e.g. `/pipeline DES-123 from feedback`. If there is feedback, show the change list and wait for Sophia to mark each item apply, skip or ask.
4. **Revise.** Apply only the items she marked apply. If none, say so and skip to adapt.
5. **Adapt.** Use the formats in the arguments. With none, show the adapter's recommendation and ask which, if any, to build. Skip if she wants none.
6. **Preflight.** On No-go, end the run with the fix list and the resume command (usually `from revise`). On Go, ask Sophia to send, print or publish it herself. Nothing is sent by the run.
7. **Close.** Run only after Sophia confirms the piece went out. Otherwise end the run with `from close` as the resume command.

## End of the run

Whether it finished or stopped, end with:

- **Run summary:** each step and its result (done, skipped and why, or where it stopped and why).
- **Resume:** the exact command to pick up from the next step, if anything is left.
- **Alignment note:** Brief, Client, System, Mission, as in CLAUDE.md.
