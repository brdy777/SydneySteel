# Sydney Atlas

Build one desktop map of Sydney, Cape Breton and surrounding areas through time. The owner launches **Start Sydney Atlas.cmd**. The active map is in `live-app`. For photo research use **Start Atlas with Research.cmd** to open the paired desk from `research` alongside it.

## Start here

- Read [the next task](docs/NEXT.md), [the plan](docs/PLAN.md) and relevant [decisions](docs/DECISIONS.md). Current owner instructions take priority. “Continue Sydney Atlas” resumes the first open step in NEXT with the owner. Consult [architecture](docs/ARCHITECTURE.md), [research standards](docs/RESEARCH.md) and the [private handoff](research/CONTINUE.md) before interpreting photographs. Check actual Git state and local review availability first. Stay read-only for planning unless asked to save.
- Use Git Bash. Run `git status -sb`, `git log -3 --oneline` and `git worktree list`. Surface pending changes before working and announce target folders. Preserve unrelated edits and owner deletions. Use GitHub as the handoff between desktop, cloud and worktrees. Fetch origin and fast-forward the tracked branch before editing. Continue Atlas and Archive Desk work on `research/atlas-preview`. Use one writer per branch. Publish any new task branch under its own name immediately. Never leave completed work only on a local branch.
- Keep the viewer usable as work proceeds. Prefer a small visible improvement with evidence and a clear path to correction. Existing placement is good enough to build on. Revisit a particular location only for a visible problem or new evidence. Never turn historical map calibration into the default task.

## Historical evidence

- Prefer dated photos, aerials, records and observed layouts. Only use plans as a last resort. Distinguish existing map references from confirmed construction. Exclude proposed geometry from the observed scene.
- Keep stable identities across dates. Preserve original files, credits, rights, source locations, date precision and uncertainty. Record observations separately from inferred intervals. A gap in coverage cannot establish demolition. Current features do not establish earlier existence.
- Reuse the same shore, brooks and street paths where justified. Record dated exceptions for actual changes. Label inferred names, approximate sites and illustrative heights. Use the same evidence for 2D and 3D. Keep local sources offline.

## Finish

Follow [developer checks](docs/WORKFLOW.md). Verify changed views in the app, stop test processes and report commands, outcomes and limitations. Review documentation at every meaningful checkpoint. Keep NEXT current with the exact source, year, marks, last confirmed finding, unresolved question, next action and any private dependencies. Update the manual for control changes and the generator for README changes. Keep the public handoff free of private notes. Distinguish tests and example geometry from historical discoveries. Review staged paths, outgoing commits and whitespace. Run checks, read the results and commit separately. The owner authorizes pushing reviewed project work to the public brdy777/SydneySteel repository. Run `python tools/sync.py` after each reviewed checkpoint and before every handoff. Verify the same branch and commit on GitHub. Report any failure explicitly. Exclude private runtime data, personal exports, secrets and restricted originals. Keep Pages unchanged. Never force-push or discard work.
