---
title: Turn a rough draft into a Short with a fact-checked reference
author: Felix Widjaja
date: Dec 2026
kind: recipe
status: draft
summary: Drop a blog draft or doc export in inbox/, ask an agent to shape it, and get a Short, a tagged reference and a list of exactly what still has to be run.
tags: [Agents, Writing, Review]
assisted: true
tested: 2026-12-17, Claude (claude.ai, agent mode), Claude Opus 5.5, on the "Route It Like Beckham" tech bite
---

![The first figure of the shaped Short: a browser racing handshakes to three relays](assets/00-result.png)

Most team drafts have one good idea, a few good sentences, and a dozen claims nobody has checked. This recipe keeps the idea
and the sentences and turns every claim into a tagged row you can check, with a list of what to run before it ships.

## You need

- This repo cloned, and a coding agent that can read files and run commands. The
  [shorts-shape skill](../../skills/shorts-shape/SKILL.md) does the work
- Node 20 for `npm run lint`
- The draft, as markdown or a doc export, in `inbox/<slug>/`

## The prompt

```text
shape inbox/<slug>
```

That's all. The skill reads the shorts repo for voice, takes the draft apart into a claim ledger, cross-checks Datum
products against earlier shorts references, and writes `tech-bites/<slug>/`.

## What you get

From the "Route It Like Beckham" tech bite (1,000 words, two embedded diagrams):

- [A Short](../../tech-bites/route-it-like-beckham/short-route-it-like-beckham.md) of about 600 words: retitled around the
  reader's task, regions instead of cities, the DNS vs race comparison as one table, no closing takeaway or call to action.
- [A reference](../../tech-bites/route-it-like-beckham/short-route-it-like-beckham-reference.md) with 24 tagged claims: 5 sourced to
  RFCs or APNIC, 1 to Datum docs, 14 the author's own, 4 open.
- [gaps.md](../../inbox/route-it-like-beckham/gaps.md) with 6 runs to capture, 5 facts to check, 4 author decisions and a figure
  redraw.

Things it caught that a quick edit would have missed: the draft's architecture diagram and its text disagree on how the
relays connect; the NLB was IPv6 only when last documented, which the draft never addresses; and the NLB's TCP health check
may not notice a dead QUIC listener.

## Where it goes wrong

| Symptom | Fix |
|---|---|
| Fills a gap with a plausible number or code snippet | The skill forbids it. If you see one, it's a bug: delete it, add the gap, and tighten the skill |
| Keeps the blog structure (question headings, closing takeaway) | Run `npm run lint`; it flags the ending. Ask it to restructure as baseline, change, difference |
| Gaps too vague to act on ("verify performance") | Ask for the exact command, sample size and what to record for each one |
| Over-trims the author's voice | Point at the sentences you want kept verbatim and rerun |

You still have to run everything in `gaps.md`. That's the point: the Short ships when the evidence exists, not when the
prose reads well.
