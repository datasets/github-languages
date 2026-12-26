# Independent check

2026-12-26, before publication. Checked by a fresh subagent (Claude Sonnet) that did not build the dataset, against Linguist release 9.8.2.

- Every row of all six files recomputed from `archive/languages.yml` with the checker's own parser: no mismatches. About 35 numbers in the text recomputed.
- First round: FAIL on one point. The README said colors "within 30" of each other count as gray; the code uses less than 30. Fixed in the README. Also reworded six sentences, shortened the axis of chart 1, and handled a tie of more than 15 extensions.
- Refresh rehearsed on a copy: new, removed and renamed languages, a new leader, ties and a different top color all passed the gate; truncated, renamed-field, empty and error-page files all stopped the build.
- Second round, on the changed parts: PASS.

Numbers in the README come from `node scripts/facts.mjs`.
