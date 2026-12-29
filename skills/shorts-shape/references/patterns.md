# Draft patterns and what to do with them

Common shapes in team drafts, especially AI-assisted ones, and the fix. The fix is usually structural, not word swaps.

| Pattern in the draft | Why it doesn't fit a Short | Do this |
|---|---|---|
| Opens on a scene or a pun ("Two fans open the page at kickoff...") | The reader's own task is missing | Keep the scene only if it is the task. Otherwise open on the task in one sentence and move the scene to a caption |
| "How we did X" narrative | Story about us, not the reader | Recast as baseline, change, observable difference |
| Question headings ("How do we get the user to the right place?") | Blog structure | Headings name the thing: "DNS picks a region", "The player picks a relay" |
| Three-bullet "why this works" lists with bold lead-ins | Reads generated, and each bullet hides a claim | Keep the claims, drop the list shape. One claim per sentence, each linked to the reference |
| A single test reported as a fact ("first picture took 1.2 s") | n = 1, no versions | Reference row tagged `[N]` with "one run". Short either drops the number or says "in one run". Gap: rerun with n and versions |
| Third-party statistic ("only about 12% of users...") | Fine if sourced and current | `[S]` with the link and the source's date. Gap: check it is still the latest figure |
| City names for Datum locations | House rule | Region names in text and captions; gap to redraw any figure that uses cities |
| "#workin on it", "coming soon", "we plan to" | No promises | State the limitation as it is today. Cut the plan |
| "The takeaway" / "In summary" / closing CTA ("Watch the next match at...") | Shorts end when the story ends | Cut. If a link matters, put it where the reader needs it |
| "Datum provides the building blocks: X, Y and Z" | Product list, no evidence | Show each product doing its job in a figure or snippet; drop the list |
| "A few dozen lines of JavaScript" with no code | A claim the reader can't check | Put the code (or the key part) in the reference. If it isn't available, gap |
| Embedded base64 images | Unreviewable, unversioned | Extract to `assets/`, rewrite alt text from what the image shows |
| Em dashes | House style | Rewrite the sentence; don't just swap the character |
| "simply", "just", "seamlessly", "behind the scenes" | Filler that hides steps | Cut, or replace with the step |
| A Slack or chat exchange quoting a named colleague, or saying where they were | Their words and whereabouts, published without asking | Keep the situation ("a tester on a plane"), drop the name, quote and place. Gap: get their OK if the author wants them back |
| A phone screenshot as a figure | Often tiny, and status or address bars leak hostnames, accounts, times | Check the pixel size and every corner. Gap: original file, cropped, labels as regions |
| "What we learned" bullets after the story | A closing summary by another name | Cut. Move the one genuinely new lesson into its own section, or into the reference's mental model |
| Figure says one thing, text another | Reader trusts the figure | List the mismatch in gaps; fix the text now if the figure is right, otherwise flag a redraw |

## Keep

- The author's genuine insight, usually one or two sentences. Quote them.
- Honest limits ("with 100 relays this would be impractical"). These are the best part of most drafts; give them a section.
- Specific numbers, with their scope attached.
