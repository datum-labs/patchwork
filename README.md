# patchwork

Where Datum Labs content gets made and collected. Three content streams, one feed for the [Labs page](https://www.datum.net/labs):

| Stream | Lives in | Who writes it |
|---|---|---|
| **Shorts** | [datum-labs/shorts](https://github.com/datum-labs/shorts), unchanged | Dan, by hand, with labs |
| **Tech Bites** | `tech-bites/` here, same layout as `datum-labs/shorts/shorts/` | Anyone: drop a draft in `inbox/`, the shaper shaves it into the Shorts shape |
| **Recipes** | `recipes/` here | Anyone: a prompt, skill or workflow that worked, written so others can rerun it |

```
inbox/<slug>/  ─shorts-shape─▶  tech-bites/<slug>/  ─review, gaps closed─▶  status: ready ──┐
                                                                                            ├─▶ dist/labs.json ─▶ /labs
chat, prompt   ──labs-recipe─▶  recipes/<slug>/     ────────────────────▶  status: ready ───┤
                                                                                            │
datum-labs/shorts/shorts/ (listed in labs.config.yaml) ─────────────────────────────────────┘
```

## Shape a Tech Bite (no setup)

1. Open a pull request that adds the draft as `inbox/<slug>/source.md`, plus any images or notes that came with it. One
   folder per draft. Use the GitHub web UI if you like: Add file, then Create new file, `inbox/my-slug/source.md`.
2. The [shape workflow](.github/workflows/shape.yaml) runs the shorts-shape skill and pushes `tech-bites/<slug>/` to your PR:
   the Short and its reference, plus `inbox/<slug>/gaps.md`. It then comments with the new angle and the top gaps.
3. Ask for changes with an `@claude` comment on the PR (the [Claude workflow](.github/workflows/claude.yaml)), for example
   `@claude apply labs-review to tech-bites/my-slug`. Or edit the files yourself.
4. CI checks the house rules. Merge with `status: evidence-needed`; set `status: ready` once `inbox/<slug>/gaps.md` is closed and a
   code owner agrees. `ready` and `published` reach the Labs page, and so does
   `evidence-needed` while the site is a gated preview.

## Work locally

```bash
git clone https://github.com/datum-labs/patchwork && cd patchwork && npm ci
# then open your coding agent in this folder
```

Then ask your agent. The skills live in [skills/](skills/) as plain markdown, so any agent can follow them; agents that load skills from a folder (Claude Code reads `.claude/skills`, a link to `skills/`) pick them up automatically.

| Say | Skill | You get |
|---|---|---|
| `shape inbox/<slug>` | [shorts-shape](skills/shorts-shape/SKILL.md) | `tech-bites/<slug>/`: a Short and a tagged reference, plus `inbox/<slug>/gaps.md` listing what to run before it ships |
| `review tech-bites/<slug>` | [labs-review](skills/labs-review/SKILL.md) | A code-owner style review and a verdict: ready, ready after fixes, or needs evidence |
| `make this a recipe` + the prompt and its output | [labs-recipe](skills/labs-recipe/SKILL.md) | `recipes/<slug>/`, with private details replaced by placeholders |

Example: [inbox/route-it-like-beckham](inbox/route-it-like-beckham/source.md) (the original tech bite) became
[tech-bites/route-it-like-beckham](tech-bites/route-it-like-beckham/short-route-it-like-beckham.md) and its
[gaps.md](inbox/route-it-like-beckham/gaps.md).

## For the site renderer

`tech-bites/<slug>/` has exactly the layout of [datum-labs/shorts/shorts/<slug>/](https://github.com/datum-labs/shorts/tree/main/shorts):
`short-<slug>.md`, `short-<slug>-reference.md` and `assets/`, so one Astro content loader can read both folders. Read the
`status` front matter field. `ready` and `published` are cleared to show. `evidence-needed` entries have open items: they are
shown only while the site is a gated preview, and `labs.json` includes them until `publish` in `labs.config.yaml` drops them. Working files (`gaps.md`, the raw draft) stay in `inbox/`, which the renderer should not read.

## Commands

```bash
npm run lint                         # house rules for tech-bites/ and recipes/
npm run lint -- tech-bites/<slug>       # one entry
npm run build                        # dist/labs.json, the statuses listed in labs.config.yaml
npm run build -- --all               # include drafts, for previewing
SHORTS_DIR=../shorts npm run build   # use a local shorts checkout instead of cloning
```

## For the website

Two files, both published by CI on every merge and hourly (so Dan's shorts show up without anything added to his repo):

- `dist/labs.json` ([schema](schema/labs-feed.schema.json)): the list page and the post page.
  Live at `https://datum-labs.github.io/patchwork/labs.json`.
- `dist/llms.txt`: every post with its markdown and reference URLs, for "Read as Markdown", agents and Ask Patch.

How the design maps to the feed:

| Design | Feed |
|---|---|
| Sidebar: Datum products, Ecosystem | `facets.products`, `facets.ecosystem` (from [taxonomy.yaml](taxonomy.yaml)); per item `products[]`, `ecosystem[]` |
| Card: thumbnail, FEATURED badge | `thumbnail` (first diagram, not the logo hero), `featured` |
| Card: category label (COMPUTE, NLB...) | `category.label` |
| Card: title, subtitle | `title`, `summary` |
| Card: avatar, "Daniel Lotterman, assisted by Patch" | `byline.avatar`, `byline.text` (from [authors.yaml](authors.yaml)) |
| Card: chips (IPv6, Kubernetes...) | `tags` |
| Post: breadcrumb "Labs > Datum Compute" | `category.label` |
| Post: eyebrow "DATUM COMPUTE · CAPTURED 9-10 NOV 2026" | `eyebrow` |
| Post: TL;DR | `summary` |
| Post: On this page | `toc` |
| Post: Hand your agent this / Edit on GitHub / Read as Markdown | `referenceMarkdownUrl` / `editUrl` / `markdownUrl` |
| Post: body | render `markdownUrl`, resolving images against `assetBase` |
| Post: Related docs / Related shorts | `relatedDocs` / `related` (slugs) |
| Sort: Popular, post count, paging, search | Site side. The feed sorts featured first, then newest |

Drafts never reach the feed. A Short from datum-labs/shorts appears only when its folder is listed under `include` in
[labs.config.yaml](labs.config.yaml), with its Labs fields (product, ecosystem, tags, featured) under `overrides`. Tech Bites
and recipes appear at the statuses listed under `publish` there.

## Rules

[AGENTS.md](AGENTS.md). It builds on the shorts [AGENTS.md](https://github.com/datum-labs/shorts/blob/main/AGENTS.md)
and adds the inbox, statuses, recipes and the `[S]` tag.
