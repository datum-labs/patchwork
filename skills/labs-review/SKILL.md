---
name: labs-review
description: Review a Labs entry (tech-bites/<slug>/ or recipes/<slug>/) or a Short in datum-labs/shorts against the house rules before it ships, and say whether it can move to ready. Use for "review", "is this ready", "check this short", or before changing status to ready.
---

# labs-review

Review like a code owner on datum-labs/gtm would: specific, file and line, with the fix. Do not rewrite the entry unless
asked; the output is a review.

## Steps

1. Run `npm run lint -- <folder>`. Every lint finding goes in the review as is; don't re-argue them.
2. Read `AGENTS.md` and the shorts repo `AGENTS.md`, then the entry: main file, reference, its `inbox/<slug>/gaps.md`, and look at every
   figure.
3. Check what lint can't:
   - **Hook.** Does the first screen name a task the reader already has? Is the baseline shown next to the change?
   - **Scope.** Is each claim limited to what was observed? One run is one run. One failing client is not "clients fail".
   - **Tags.** Pick the three strongest claims in the Short and trace each to its reference row. Is the tag earned? Does
     `[V]` have a date, versions, region and sample size? Does `[S]` link to a page that says it?
   - **Consistency.** Snippet, figure and manifest say the same thing. Numbers match between Short, reference and figure.
   - **Figures.** Alt text describes the figure. Readable at phone width. Regions, not cities. Editable source present.
   - **Safety.** No real hostnames, account names, IDs or tokens in text, captures or images (look at the images).
     Anything a reader will copy that is weaker than what they should run carries a warning in the file itself.
   - **Docs.** Anything that contradicts datum.net/docs is either fixed or worded as an observation with a docs issue.
   - **Ending.** Stops when the story is told.
   - **Gaps.** Every open `gaps.md` item is still real; nothing the review found is missing from it.
4. Verdict, one of: **ready**, **ready after fixes** (all fixes are edits, no new evidence needed), or **needs evidence**
   (list what to run).

## Output

```
Verdict: <ready | ready after fixes | needs evidence>

Must fix
- <file>:<line>  <problem>. <fix>.

Should fix
- ...

Evidence to capture
- <claim>: <exact run>.

Good
- <one or two things to keep, so they survive the next edit>
```

Keep it under a page. If asked to apply the fixes, apply only "Must fix" and "Should fix", rerun lint, and add anything
that needs evidence to `gaps.md` instead of guessing.
