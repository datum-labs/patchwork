---
name: labs-recipe
description: Turn a prompt, skill, chat transcript or workflow someone used with an AI tool into a Labs recipe in recipes/<slug>/ that others can rerun. Use when someone says "make this a recipe", shares a prompt that worked, or drops a chat export they want to share.
---

# labs-recipe

A recipe is something a reader can rerun and get the same kind of result. It is only as good as the evidence that it
worked, so the real prompt and the real output are the core of it.

## Steps

1. Collect, from the person or the files they point to:
   - the prompt(s) exactly as run, or the skill and the request that triggered it;
   - the tool and model, and the date it was run;
   - the actual output, or a link to it;
   - what they had to fix by hand afterwards.
   If the prompt or the output is missing, ask for it. Do not reconstruct a prompt from memory or write an example output.
2. Strip anything private: real hostnames, project and org names, account IDs, tokens, customer names, internal URLs.
   Replace with `<placeholders>` and `example`/`.invalid` names, in the prompt and the output alike.
3. Generalize only the parts that vary: turn the person's specific inputs into `<placeholders>`, leave the wording that made
   it work alone.
4. Write `recipes/<slug>/recipe-<slug>.md` from `templates/recipe.md`:
   - `tested:` is the date, tool and model it was actually run with.
   - "What you get" shows real output, trimmed. Save long output under `assets/` and link it.
   - "Where it goes wrong" comes from what the person fixed by hand. If they fixed nothing, say it was run once.
   - Keep `status: draft`.
5. If the recipe is a skill in this repo (or should become one), link to its `SKILL.md` and say so.
6. `npm run lint -- recipes/<slug>` and fix what it finds.
7. Tell the person what you generalized and what you removed for privacy, in two or three lines.

## Good recipes

- Do one job. "Generate a Workload manifest from a compose file" beats "Use AI with Datum".
- Name the inputs the reader must bring.
- Say what the reader still has to check by hand. That is usually the most useful line.
