# Running Sydney Atlas with Codex

Start with [AGENTS.md](../AGENTS.md), [NEXT.md](NEXT.md), [the plan](PLAN.md) and [decisions](DECISIONS.md). The owner sets priorities and approves publication. Codex coordinates work, verifies sources, updates the handoff and handles any approved Gemini review.

## Local setup

Use Git Bash on Windows, Git, Python 3.12 or later on PATH, uv, Node 24 or newer with npm and installed Chrome. From a fresh checkout run `npm ci`, `npm run hooks:install` and `npm run check` separately. The hook installer uses repository-local Git configuration and will stop if it finds an unrelated hooks path or active hooks. The complete check uses uv to resolve pinned dependencies on first use. A worktree needs its own node_modules. Shared Git configuration applies to all worktrees of this clone.

This clone has `git config --local push.default nothing`. A plain push without an explicit target fails even when an older branch lacks the hooks. This setting is separate from the hook installer.

## Git and releases

1. Check `git status -sb`, `git log -3 --oneline` and `git worktree list`. Preserve unrelated work. Identify active tasks on other branches before starting.
2. Use `git switch -c atlas/<task> atlas/integration` for a bounded change. Give independent tasks separate worktrees only when their inputs do not overlap. Do not use the public default branch as a development baseline.
3. Keep the implementation, tests and relevant records together. Run the fast check and affected suites. Inspect visual results. Stage explicit paths, inspect `git diff --cached` and `git diff --cached --check`, then commit separately. The pre-commit hook checks a temporary export of the index, so unstaged fixes cannot disguise a bad snapshot.
4. Before integrating, run `npm run check:full` from a clean checkout of the candidate. Resolve any failure or record it as blocked. Review the combined diff against atlas/integration. When the base is unchanged, switch back and fast-forward with `git merge --ff-only atlas/<task>`. Rerun checks if the integrated content differs. Use a reviewed revert for a bad integrated change.
5. Keep the current research history local. The remote repository is public. GitHub Pages last served the root of `3d-steelplant` and `master` was the default. Verify these settings and remote heads before a release. Local commit `3ca1be9` contains archive originals with mixed redistribution terms. Removing them in a later commit would still expose history.
6. The pre-push hook rejects updates to either public branch and any update carrying that baseline. It is an accident guard on checkouts containing these hooks. It cannot enforce remote policy or run from older checkouts without the hook files. For an explicitly approved, rights-reviewed update, the single-use environment value `ATLAS_REVIEWED_PUSH` must match the full target ref, an @ sign and exact local object ID. Never set it permanently. Prefer a clean export of approved public files with separate history for publishing.
7. After authorization for a suitable remote, use pull requests against integration with evidence, plan links, previews and command outcomes. A release is a separate decision. Verify the deployed revision, actual page, scripts, asset links and rollback revision.

## Checks

| Command | Coverage |
| --- | --- |
| `npm run check` | Local documentation links and handoff sections, generated guide, CSV and JS register parity, IDs, years, credits, rights fields, coordinates, original file hashes, archive inventory, map fingerprints and measurement agreement |
| `python tools/check.py --staged` | Whitespace and the fast checks against a disposable export of staged files |
| `python tests/workflow.py` | Controlled failures for a stale report, changed input, reclassified checks in both versions and broken link |
| `python tools/check.py --rebuild` | Fast checks and 14 generated outputs rebuilt in isolation. Compares text with normalised newlines and WebP bytes exactly |
| `npm run test:alignment` | Offline overlay, map modes, navigation and check markers |
| `npm test` | Atlas, library, selection, exports and offline browser behaviour |
| `npm run test:desktop` | Uses runtime/Sydney Atlas.exe when present, otherwise installed Electron. Record which ran |
| `npm run test:3d` | Standalone 3D scenes, dated zones, shared camera and offline behaviour |
| `npm run check:full` | Rebuild, rejection tests and all four application suites |
| `npm run check:gemini` | Optional external synthetic probe. Consumes quota. Excluded from Git hooks and CI |

The first registration has 15 reserved checks. The fast check flags RMS of 7 m or greater, median of 3.1 m or greater and worst error of 18 m or greater. Retain the original benchmark and version later validation sets. Never move a point, change a threshold or replace a screenshot just to pass. The complete rebuild detects differences beyond these summary checks. Investigate renderer changes before accepting a different raster. Human review still determines whether a historical inference is defensible.

The [GitHub Actions file](../.github/workflows/atlas.yml) defines read-only Windows checks for atlas branches and pull requests into atlas/integration. It does not deploy. The full rebuild and desktop test are local requirements. A hosted run remains unverified until an approved remote contains the workflow and the necessary inputs.

## Documentation and generated files

- Update [NEXT](NEXT.md) at a handoff. Keep one ready task with its goal, boundaries, proof, dependencies and next safe step. Include the starting revision when work begins. Link evidence and keep completed implementation history in Git.
- Change [the plan](PLAN.md) when direction changes and [decisions](DECISIONS.md) when a consequential choice needs a rationale. Avoid copying measurements into hand-maintained summaries.
- Change library inputs or `tools/build_library.py`, run `uv run tools/build_library.py`, then `python tools/write_guide.py`. README is generated. Archival acquisition is a separate, intentional action.
- For the map follow [ALIGNMENT](ALIGNMENT.md). For deliberate regeneration run `uv run tools/align1900.py` then `uv run tools/revise1900.py` and `uv run tools/ashby.py`. Keep the frozen second observation set intact. The revised original-check RMS must remain under 6 m. Use `node tests/alignment.cjs --previews` and `npm run previews` for intended visual updates. Review both output and diff.
- The device-only desktop task “Sydney Atlas weekly consistency check” is scheduled for Mondays at 10 am local time. It inspects the clean local integration checkout, runs the fast check and reports drift. It skips dirty, busy or other-branch checkouts. No automatic corrections, Gemini requests or publication. The machine and desktop app must be running. Manage the task in Scheduled on this device. Cloning the repo does not install a schedule.

## Gemini through agy

`npm run check:gemini` runs a synthetic numeric question in a temporary directory using agy 1.6.4, plan mode, sandbox flag, an embedded server, a timeout and JSON output. It checks the returned median and RMS independently. Review the spatial limitation yourself. This confirms the CLI request path. Filesystem isolation and image interpretation require separate validation.

Use `agy --no-server models` if model availability changes. Do not combine plan mode with `--disable-slash-commands` on this version because the CLI reports that it disables plan mode. Do not bypass permissions. Use only approved data in a minimal directory. Keep private scans and credentials out of prompts. No broad workspace access is needed.

For an independent reading, withhold the expected result. Ask for the observation, precise citation, pixel or line reference, confidence, alternatives and disconfirming evidence. Codex checks each claim against original evidence and records accepted or disputed findings. A second model reading the same sheet still counts as one historical source.

## Recovery drill

In a clean worktree, read the instructions and identify the next task and release risks without chat history. Run the fast check. Stage an intentionally stale report in that disposable worktree, restore only its working copy and run `git hook run pre-commit`. It must reject the staged report. Restore the disposable index and rerun. Keep the user’s working folder untouched.

[Project instructions](https://developers.openai.com/codex/guides/agents-md/) · [Desktop worktrees](https://developers.openai.com/codex/app/worktrees/) · [Scheduled tasks](https://developers.openai.com/codex/app/automations/)
