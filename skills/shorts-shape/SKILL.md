---
name: shorts-shape
description: Shave a Tech Bite or other rough draft in inbox/<slug>/ (blog draft, doc export, notes, AI-written post) into the Shorts shape of datum-labs/shorts, with a tagged reference and a gaps list. Use when someone says "shape", "shave", "Shorts shape", "turn this into a short", or drops a draft in inbox/.
---

# shorts-shape

Turn a draft into `tech-bites/<slug>/` (a Short and its reference, laid out exactly like `datum-labs/shorts/shorts/<slug>/`) plus `inbox/<slug>/gaps.md`. The bar is Dan's shorts in
[datum-labs/shorts](https://github.com/datum-labs/shorts). The job is editing, not ghostwriting: the author stays the author,
their point stays the point, and nothing gets more certain than the draft's evidence allows.

## 0. Calibrate (every time)

1. Read `AGENTS.md` here and the shorts repo `AGENTS.md`.
2. Read one Short and the first 150 lines of its reference from the shorts repo, so the voice is in your head, not
   paraphrased. Use `.cache/shorts/` if it exists; otherwise `git clone --depth 1 https://github.com/datum-labs/shorts .cache/shorts`.
   `datumctl-podman-docker` is the best model for shape; `istio` for a comparison of options.
3. Read `references/patterns.md` in this skill.
4. For each Datum product the draft uses (Compute, ALB, NLB, DNS, ...), grep the shorts references for what has already been
   measured or read from the docs: `grep -rn -i '<product>' .cache/shorts/shorts/*/*-reference.md`. Earlier findings (an
   address family, a health check, a missing feature) often change what the draft can claim.

## 1. Take the draft apart

1. Read every file in `inbox/<slug>/`. Do not edit them; the only file you add there is `gaps.md`.
2. Pull inline images out: `python3 skills/shorts-shape/scripts/extract_images.py inbox/<slug>/<file>.md tech-bites/<slug>/assets/`.
   Look at each image. Write down what it actually shows, because the text and the figure often disagree. Rename each file
   to `NN-what-it-shows.png` once you know.
3. Build the **claim ledger** before writing anything. One row per factual claim in the draft: what it says, where, and its
   tag. Commands, timings, versions, percentages, "X works with Y", "Z is not supported", architecture statements, and
   anything a reader would copy all count. Opinions and framing do not.
   - `[V]` only if the draft carries the evidence (a transcript, a log, a date and a number with its sample size).
   - `[S]` for an external source the draft links; open it and check the claim matches.
   - `[D]` only after you have found it in Datum's docs.
   - `[N]` for something the author states from their own work with no evidence attached.
   - `[?]` for everything else.
4. List the **mismatches**: figure vs text, number vs number, region vs city, a claim in the intro that the body never
   supports.

## 2. Find the story

Answer these in a scratch note before drafting. If you can't, the gap goes in `gaps.md` under "Edits that need the author".

- What task does the reader recognize? (Not "how we built X". "Your viewers land on the wrong server" is a task.)
- What is the baseline, what changes, and what is the observable difference?
- Which one figure carries it? Which existing figure can be reused, and which has to be redrawn?
- Title: the outcome, in the reader's words. Keep any pun only as a subtitle or not at all.

## 3. Write the Short

Start from `templates/short.md`. File: `tech-bites/<slug>/short-<slug>.md`.

- Front matter: keep the draft's author and date (add them to `authors.yaml` if new). `status: evidence-needed` if any gap
  is open, else `draft`. `summary` is the card subtitle and the page TL;DR: under 160 characters. `product` is the one
  product the post is mostly about (card category, breadcrumb); `products`, `ecosystem` and `tags` drive the Labs filters
  and chips, using keys from `taxonomy.yaml`. Set `assisted: true`: the byline then credits Patch.
- If the draft's own first line under the hero is a good capture line (product, versions, dates), make it the italic
  eyebrow line, as Dan does.
- Under 900 words. Visual and light. A snippet, a figure, a caption, a link into the reference.
- Every number or hard claim in the Short links to the reference section that holds it.
- Regions, not cities (`us-east-1`, not Ashburn). Product names as Datum writes them.
- No em dashes. No "soon", no roadmap. No closing summary, takeaway, or call to action: stop when the story is told.
- Keep the author's best sentences verbatim when they are already good. Most drafts have three or four.
- Figures need alt text that says what the figure shows. If a figure uses city names or disagrees with the text, keep it
  for now and add a redraw item to `gaps.md`.

## 4. Write the reference

Start from `templates/reference.md`. File: `tech-bites/<slug>/short-<slug>-reference.md`.

- The claim ledger becomes the claims table, every row tagged. Group the rest into numbered sections a Short can link to.
- Put the draft's reasoning (why QUIC, why not DNS) in "How it works", tagged the same way.
- "Experiments and transcripts" holds only evidence that exists. If there is none, say so in one line.
- "Limits and open questions" lists every `[?]`.
- Sources: links you opened, with what each one supports.
- Open each section that covers a Datum product with a `**Docs:**` line linking the datum.net/docs pages you checked. The
  Labs page builds "Related docs" from these.

## 5. Write gaps.md

Start from `templates/gaps.md`. File: `inbox/<slug>/gaps.md`, next to the draft. Nothing but the Short, the reference
and `assets/` goes in `tech-bites/<slug>/`: the site renders that folder. Each unchecked item names the claim, where it lives, and the exact action that closes it:
the command to run, what to record (versions, date, region, sample size), or the docs page to check. Specific enough that
someone other than the author could do it. Group by: evidence to capture, facts to check, edits that need the author,
safety.

## 6. Check and hand back

1. `npm run lint -- tech-bites/<slug>`. Fix everything except items that wait on `gaps.md`.
2. `npm run build -- --all` and confirm the entry shows up with a sensible title, summary and hero.
3. Tell the person, briefly: the new title and angle, how many claims are tagged what, the top three gaps, and any edit
   you were unsure about. Do not paste the Short back to them.

## Never

- Invent a measurement, transcript, version, date, quote, customer or result. If the draft says "in one Chrome test", the
  reference says one test, `[N]`, and `gaps.md` asks for a proper run.
- Upgrade a tag because the claim sounds right.
- Promise a fix ("#workin on it" becomes a limitation stated plainly, or it is cut).
- Publish: `status: ready` is a human decision after `gaps.md` is closed.
