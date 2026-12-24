# Sydney Atlas

## Start each session

- Read [the next task](docs/NEXT.md) and the relevant part of [the plan](docs/PLAN.md). Check [decisions](docs/DECISIONS.md) before changing historical assumptions. Follow current user instructions first.
- Run `git status -sb`, `git log -3 --oneline` and `git worktree list`. Surface existing changes before working. Confirm paths, actual behaviour and the active branch. Announce target folders before writing. Use Git Bash on this Windows machine.
- “Continue Sydney Atlas” means resume the first ready task unless the owner directs otherwise. Name its scope and proof. Preserve unrelated work. Stay read-only for planning requests unless asked to save.
- Local development starts at `atlas/integration`. Use a short-lived `atlas/<task>` branch for each independent change. One writer per shared input. Do not push, publish, change remote settings or send research material outside the project without authorization. The public site serves the root of `3d-steelplant`. Local history contains rights-sensitive originals.

## Working rules

- Preserve originals and stable IDs. Record source, date precision, page or pixel location, interpretation and uncertainty. Never infer historical existence, removal or exact dates from modern geometry or missing traces. Treat proposals and approximate heights explicitly.
- For map work read [the registration notes](docs/ALIGNMENT.md). Keep the original benchmark and any new validation set separate. Report failures and sparse areas. Avoid live imagery.
- Edit generators and input records. Regenerate outputs, including README via `python tools/write_guide.py`. Keep documentation, tests and changed behaviour together. Avoid duplicating generated measurements.
- Use `uv` for Python dependencies. Run `npm run check` and affected suites from [the workflow](docs/WORKFLOW.md). Inspect changed screens and map evidence. Before integration run `npm run check:full`. Record the actual commands, outcomes and unverified parts. Stop temporary processes.
- Update [NEXT](docs/NEXT.md) with evidence, blockers and the next action at a handoff. Update [DECISIONS](docs/DECISIONS.md) for significant choices and the plan for changes in direction. Leave completed implementation history in Git.
- Inspect the staged diff and `git diff --cached --check`. Stage only task paths. Read test results before a separate commit. Integrate locally after review. No blanket staging, hard resets or automatic publishing.

## Code Review Rules

Check source rights, historical date leakage, duplicate or missing IDs, evidence for moved geometry, holdout independence, generator drift, offline use and regression coverage. Gemini through agy is an optional second reader. Use only authorized material, verify the response independently and keep the reviewer out of the main checkout.
