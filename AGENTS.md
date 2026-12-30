# AGENTS.md

This repo turns rough team drafts into Labs content and builds the one feed the Labs page reads. The writing standard is
the one in [datum-labs/shorts AGENTS.md](https://github.com/datum-labs/shorts/blob/main/AGENTS.md). Read it first; this
file only adds what is specific to here.

## Map

```
inbox/<slug>/                 a Tech Bite as it arrived, never published
  source.md (and attachments) the original. Never edited
  gaps.md                     what has to be run or checked before the shaped version ships
tech-bites/<slug>/            the shaped Tech Bite. Same layout as datum-labs/shorts/shorts/<slug>/, nothing else in it,
                              because the site renderer reads both folders the same way
  short-<slug>.md             the story
  short-<slug>-reference.md   the facts, tagged
  assets/                     figures with alt text, editable sources next to exports, assets/lab/ for scripts and data
recipes/<slug>/               AI recipes: a prompt, skill or workflow someone can rerun
  recipe-<slug>.md            the recipe
templates/                    starting files for each of the above
skills/                       shorts-shape, labs-review, labs-recipe (plain markdown; .claude/skills links here)
scripts/                      lint.mjs (house rules), build-feed.mjs (dist/labs.json for the website)
labs.config.yaml              feed sources, which of Dan's shorts are included, Labs-only metadata for them
```

## Kinds and status

| kind | What it is | Main file |
|---|---|---|
| `short` | A short visual story about doing something on Datum, with a reference | `short-<slug>.md` |
| `recipe` | A repeatable way to get a result with an AI tool: prompt, skill or workflow, plus what it produced | `recipe-<slug>.md` |

| status | Meaning | On the Labs page |
|---|---|---|
| `draft` | Being shaped | No |
| `evidence-needed` | Reads well, but `inbox/<slug>/gaps.md` has open items | Yes, while the site is a gated preview |
| `ready` | Gaps closed, reviewed by a code owner | Yes |
| `published` | Live | Yes |

Dan's shorts are not copied here. `build-feed.mjs` reads them from datum-labs/shorts at build time, and a short appears on the
page only when its folder is listed under `include` in `labs.config.yaml`.

## Shaping a draft

Use the `shorts-shape` skill ([skills/shorts-shape/SKILL.md](skills/shorts-shape/SKILL.md)). The rules it follows, in short:

- The draft is a source, not a script. Keep the author's point and their best lines; rebuild the structure.
- Every claim in the draft becomes a row in the reference with a tag. Anything not shown by the draft's own evidence is `[?]`
  and gets a line in `gaps.md` saying exactly what to run or check.
- Never invent a measurement, a command output, a version or a date. A gap is better than a guess.
- Keep the author as author. Shaping is editing.
- `status` stays `evidence-needed` while `gaps.md` has open items.

## Automation

- `.github/workflows/shape.yaml` runs shorts-shape on pull requests that add a new `inbox/<slug>/` and pushes the entry to
  the PR. `.github/workflows/claude.yaml` answers `@claude` comments. Both run as the Claude GitHub App with the
  `ANTHROPIC_API_KEY` secret, and may change only `tech-bites/`, `inbox/<slug>/gaps.md`, `recipes/`, `authors.yaml` and `taxonomy.yaml`.
- `.github/workflows/ci.yaml` is Datum's required check (`ci-basic`): `npm ci`, then `npm run lint` and `npm run build`.
- `.github/workflows/publish-feed.yaml` publishes `dist/` to GitHub Pages on merge and hourly.

## Tags

Same as the shorts, plus `[S]` for published third-party sources.

| Tag | Meaning |
|---|---|
| `[V]` | Run live in a Datum project on the date given |
| `[D]` | Datum docs |
| `[S]` | Published third-party source, linked |
| `[C]` | CLI or API output |
| `[N]` | Author's field note or claim, not re-run |
| `[?]` | Open or untested |

## Checks

`npm run lint` runs the machine-checkable rules: front matter, em dashes, city names in Shorts, promises about unreleased
work, closing summaries and calls to action, missing alt text, broken relative links and anchors, inline base64 images and
anything that looks like a credential. Drafts get `todo`; `ready` and `published` entries fail on errors. Inline images and
credentials always fail.

The rest (is the claim scoped to what was observed, does the figure match the text, is the hook a task the reader knows) is
the `labs-review` skill and a human reviewer.

## Pull requests

- Title: `labs (<kind>): <title>`, for example `labs (short): Let the player pick the relay`. `chore: ...` for the rest.
- An inbox drop and its shaped entry can land in one PR. Say in the description which parts were shaped by an agent.
- Commits carry the human author's attribution only.
- Reviews come from `.github/CODEOWNERS`.
