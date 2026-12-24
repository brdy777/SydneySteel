# Sydney Atlas handoff

## Next task

**Ready after workflow setup — investigate the Pitt and Bentinck discrepancy.** Start from the current local `atlas/integration` tip. Inspect the actual checkout and create `atlas/1900-pitt-bentinck` when research begins. The other priority locations are High and Whitney, then Buller and Kitchener.

1. Open [the comparison](../alignment.html), select the largest check and compare neighbouring blocks with the [uncropped original](../assets/1265.jpg).
2. Confirm printed corridor centres, scan pixel coordinates, names, street order and current road segment IDs. Find an independently dated plan or photograph that can distinguish a real street change from a reading error.
3. Record evidence, competing explanations and what remains unknown. No alteration to the first fit, checks, source rasters or application for this investigation. If correction is justified, propose a separate revision with new reserved evidence.

Done when a reader can reproduce the comparison and see a supported explanation or a specific unresolved question. The plant and shoreline remain unverified. Later work includes registering the 1904 Whitney Pier blueprint and reconstructing the first dated street sections.

## Evidence

- [Reconstruction plan](PLAN.md), [decisions](DECISIONS.md), [workflow](WORKFLOW.md).
- Local research baseline `3ca1be9`, original 1900 comparison `fb8f390`, original plans `b5381a9`.
- [Measurements](../data/alignment/residuals.csv), [scan observations](../data/alignment/points.csv), [road snapshot](../data/alignment/roads.json), [report](../data/alignment/report.md).
- The public site remains separate. Local history includes material requiring rights review.

## Verification

Initial checkout checks passed with `npm test`, `npm run test:desktop` using Sydney Atlas.exe, `npm run test:legacy` and `node tests/alignment.cjs`. Verify the current tip before relying on these results. Update this section at each handoff with the commands run, outcome and any remaining limits.
