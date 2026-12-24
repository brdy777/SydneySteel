# Sydney Atlas

Build one desktop map of Sydney, Cape Breton and surrounding areas through time. The owner launches **Start Sydney Atlas.cmd**. Keep every new user feature in that window. The active app is in `live-app`. Older research screens are inactive. Never send the owner to a web file, a test command, a review queue or a separate viewer.

## Start here

- Read [the next task](docs/NEXT.md), [the plan](docs/PLAN.md) and relevant [decisions](docs/DECISIONS.md). Current owner instructions take priority. “Continue Sydney Atlas” resumes the first ready map task. Stay read-only for planning unless asked to save.
- Use Git Bash. Run `git status -sb`, `git log -3 --oneline` and `git worktree list`. Surface pending changes before working and announce target folders. Preserve unrelated edits and owner deletions. Branch from local atlas/integration for independent work and coordinate shared inputs.
- Keep the viewer usable as work proceeds. Prefer a small visible improvement with evidence and a clear path to correction. Existing placement is good enough to build on. Revisit a particular location only for a visible problem or new evidence. Never turn historical map calibration into the default task.

## Historical evidence

- Prefer dated photos, aerials, records and observed layouts. Only use plans as a last resort. Distinguish existing map references from confirmed construction. Exclude proposed geometry from the observed scene.
- Keep stable identities across dates. Preserve original files, credits, rights, source locations, date precision and uncertainty. Record observations separately from inferred intervals. A gap in coverage cannot establish demolition. Current features do not establish earlier existence.
- Reuse the same shore, brooks and street paths where justified. Record dated exceptions for actual changes. Label inferred names, approximate sites and illustrative heights. Use the same evidence for 2D and 3D. Keep local sources offline.

## Finish

Follow [developer checks](docs/WORKFLOW.md). Verify changed views in the app, stop test processes and report commands, outcomes and limitations. Update NEXT with a useful map task, evidence and blockers. Keep completed work in Git. Update decisions or the plan when direction changes. Review staged paths and whitespace, read test results before committing separately and integrate locally after review. Never push, publish, alter remote settings or send project materials externally without permission. History contains restricted originals.
