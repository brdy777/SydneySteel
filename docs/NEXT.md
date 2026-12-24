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

Workflow implementation at `8818785` passed `npm ci` and `npm run check:full` in a clean detached worktree using electron.exe. All eight regenerated files matched. Four deliberate drift cases and all four application suites passed. The primary checkout also passed the desktop test with Sydney Atlas.exe.

The staged hook rejected a stale report even when the unstaged copy was correct, then passed after the disposable index was restored. Simulated pre-push input for master, Pages and a branch carrying the research baseline was rejected. No push or live deployment occurred. Hosted GitHub Actions and the first scheduled Monday review remain unverified.

`npm run check:gemini` passed with agy 1.6.4 and gemini-4-neon-high. For synthetic gaps of 2, 3 and 20 metres the reply gave median 3 and RMS 11.73 and identified the single-street limitation. No historical evidence was submitted. Image review and sandbox isolation remain unverified.

At the next handoff replace this section with the revision, commands, outcomes and remaining limits.
