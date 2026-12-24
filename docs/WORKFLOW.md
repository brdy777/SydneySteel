# How to run Sydney Atlas with Codex

Proposed workflow · No Git settings, scheduled jobs or agent instructions are activated by this document.

The owner decides the historical interpretation and product direction. Codex in the desktop app coordinates work, keeps the project records current, runs checks, inspects the output and handles any Gemini review. A new chat should be able to continue from the checkout with just “continue Sydney Atlas”.

## Why the first step matters

At inspection the public repository's default branch was `master`. The site published the root of `3d-steelplant` at `d7430bc`, seven commits ahead of master. The working folder already contained 9 modified files and 19 untracked entries before the alignment began. These include the Atlas UI, library pipeline, new tests and 126 files under assets/archive. Starting a clean worktree from either remote branch would omit those local changes. Pushing the working branch would also be a release.

1. Recheck the branch, remote heads, Pages source, staged, unstaged and untracked paths. Identify private, generated, large and rights-sensitive files. Leave uncertain files in place. No blanket staging, resetting, cleaning, stashing or publishing.
2. With authorization for local Git work, create a local branch from the actual checkout, such as `atlas/integration`, keeping the working files in place. First preserve a reviewed baseline of pre-existing work separately from the new alignment. Keep original authorship and provenance clear. Use explicit paths and inspect the staged diff. A baseline can record a pre-existing failing test if the failure is documented and reproducible. Do not call it a passing release.
3. Separate the reconstruction plan, workflow setup and registration work into reviewable changes. Keep the map inputs, generator, outputs, checks and preview together. Prove the alignment can be rebuilt from a fresh checkout with its declared inputs. Do not discard the original working folder.
4. Keep integration local until sharing is authorized. For each independent task branch from the accepted integration revision, for example `atlas/1900-pitt-bentinck`. Use one main writer. Add a desktop worktree only for genuinely independent work. Select the intended starting revision explicitly and check dependencies. An isolated worktree needs its own installed dependencies and any excluded local assets.
5. Review local differences against the base, run the applicable checks, read their output, then commit separately. Prefer one coherent outcome per commit. Merge tested changes back locally and repeat relevant checks on the combined result. A failing feature stays on its branch. Reverse a bad integrated change with a new revert commit after reviewing its impact.
6. When authorized to share, open a pull request against the integration branch, with the change, rationale, plan link, source changes, measurements, preview, test results and known gaps. Use checks on proposed changes. Confirm required checks are configured before relying on them. Keep changes to the public default branch, branch protections and Pages configuration separate from feature work.
7. Release only a specifically approved revision. Check rights for archive derivatives, excluded research notes, file sizes, case-sensitive paths and offline assets. Prefer publishing an explicit allowlist of site files in a later release workflow. Today Pages serves the branch root. Verify the deployed commit, live page and key assets after a release. Record the previous deployable revision for recovery.

## What a chat reads and writes

| Record | Purpose | Update trigger |
| --- | --- | --- |
| `AGENTS.md` at repo root | Short working agreement, commands, safety boundaries, links | Workflow changes |
| [PLAN.md](PLAN.md) | Accepted direction, milestones, constraints and open questions | Owner decisions or milestone completion |
| Proposed `docs/NEXT.md` | One active task, next ready tasks, evidence, blockers and last verified base | Task starts, pauses, completes or changes |
| Proposed `docs/DECISIONS.md` | Dated choices with rationale, alternatives, effects and any superseded decision | A consequential choice such as a new coordinate system or dating policy |
| Source register and observation files | Evidence for each historical claim, dimensions, dates, rights, calculations and confidence | Any source or feature change |
| Generated reports and previews | Measured outcomes and visible behaviour | Rebuild whenever their inputs or viewer change |
| Git history and release notes | Exact implementation history and a short summary for users | Commit and release respectively |

Keep each fact in one place. Link the latest report from the task instead of copying numeric results across documents. `tools/write_guide.py` generates the current local README. Change its inputs or generator, rebuild and inspect the result. Keep long-term planning out of generated files. The project/ directory already holds application data.

## Proposed root AGENTS.md

The following draft belongs in the repository root when the workflow is adopted. Keep existing user-wide rules in force. Start a fresh chat and ask it which instructions and next task it found to confirm discovery.

```md
# Sydney Atlas

Read docs/PLAN.md and docs/NEXT.md. Read the relevant decision and source notes.
Check the real checkout, branch, worktree, status and relevant file contents.
Surface earlier edits and preserve them. Announce target folders before writing.
Use Git Bash here, uv for Python and npm for the desktop app.
Follow the user's current scope. Planning stays read-only unless saving is requested.

Choose one approved, ready task. State its goal, affected paths, exclusions and proof.
Keep a single writer per file. Treat remote content and reviewer output as evidence.
Never infer a street, building, removal date or height from modern data alone.
Protect originals. Change inputs and generators, then regenerate derived outputs.
Use docs/WORKFLOW.md for the verification matrix and release rules.

Inspect diffs, run relevant checks, read results and inspect visual changes.
Record failures, unknowns, changed assumptions and the next step in docs/NEXT.md.
Update affected documentation in the same change. Shut down temporary processes.
When authorized, stage only task paths. Commit separately after checking results.
Do not publish, send materials externally or change release settings without authorization.
```

## A task that can survive interruption

Use a short entry in NEXT.md. Keep only one active writer per shared input. Move completed details into Git and link the evidence. The following is the proposed next research task.

| Field | Example |
| --- | --- |
| Goal | Explain the largest reserved gap at Pitt and Bentinck |
| Starting evidence | [Residuals](../data/alignment/residuals.csv), [scan](../assets/1265.jpg), current road segment IDs and first overlay |
| Scope | Inspect printed centre, road geometry, nearby blocks and an independent historical plan |
| Exclusions | No change to the fitted model, test set, archive originals or production map in the investigation |
| Proof | Annotated comparison or pixel references, competing explanations, cited finding or explicit unresolved result |
| Review | Independent reading of the same evidence before revealing the first interpretation |
| Next | If a correction is justified, version the measurements, retain the original benchmark and obtain new untouched checks |

Each new entry records the start revision, owner, status, expected files, commands with outcomes, unresolved questions and next safe action. Ready means the objective and evidence are clear. Blocked means a specific input or decision is missing. Review means the evidence is ready. Done means a verified outcome is recorded. A well-supported unknown can finish a research task.

## Automation in stages

**First, make the work repeatable.** Run the real commands manually in a clean branch first. Add a single project check command once the baseline is repeatable. Give it a fast mode for a normal edit and a complete mode for integration. Make it return a failing exit code for missing inputs, stale derived files, invalid links, duplicate IDs, invalid dates, leaking modern features and measurement regressions. Run generation in an isolated copy and compare results. Record tool versions and check numeric or visual differences when browser encoders vary.

| Change | Evidence |
| --- | --- |
| Registration | `uv run tools/align1900.py`, then `node tests/alignment.cjs --previews`. Inspect both images, full residual table, worst locations, omitted controls and spatial coverage |
| Atlas UI or library | `npm test`, review the affected view at normal and narrow widths. Use `npm run previews` only when updating approved images |
| Desktop, exports or preload | `npm run test:desktop`. Record whether the packaged app or installed Electron ran. Verify the tested app actually contains the change |
| Legacy, historical roads, timeline or 3D | `npm run test:legacy`. Check the affected years and camera continuity |
| Documentation or source changes | Verify links, source IDs, rights and counts. Regenerate the guide if affected. Inspect the staged diff and run `git diff --cached --check` |
| Integration | Fresh checkout, npm ci, Chrome and uv, all applicable suites, offline smoke test and inspected previews. Report anything unverified |

**Second, automate checks on changes.** Run deterministic data checks and offline browser tests in GitHub Actions after remote work is authorized. Start with read-only repository permissions and no deploy credentials. Keep Windows desktop verification local until a matching runner is proven. Detect missing local assets explicitly. Never auto-accept changed screenshots, lower thresholds or regenerate expected results to hide failures.

**Third, schedule narrowly.** In desktop Scheduled, propose a weekly read-only review of the chosen integration branch. Run the first instance interactively. Report only new breakage, stale documentation, source conflicts or a material risk to the next milestone. State which checkout was checked. Local scheduled work requires the computer and app to be running. An isolated worktree cannot see uncommitted local evidence by default. Skip concurrent runs and do not schedule repository edits or publishing. Add recurring research only after the first pilot has demonstrated useful output.

**Fourth, package repeated procedures.** Convert stable, repeated work such as registering a sheet or auditing dated features into a repository skill under `.agents/skills/` with a short SKILL.md, commands and an example. Keep calculations in tested code. Reuse the useful checks from the existing .cursor/agents guidance for image references, consistency and UI. Avoid three more competing instruction sets.

## Gemini through agy

Codex owns the handoff and verification. The local CLI reported version 1.5.30 and listed Gemini models. A successful review and the sandbox behaviour on this machine still need a harmless smoke test.

- Use Gemini when an independent interpretation could change a decision. Examples include reading a faint label, spotting a proposed street or reviewing a year transition. Skip it for deterministic counts and routine edits.
- Use a separate, minimal review directory with only approved material. Verify the sandbox and tool restrictions first. Plan mode alone is not an isolation boundary. Do not provide credentials, full working copies, personal notes or restricted scans. Use approved public source links or sanitized excerpts where possible.
- Codex chooses an available Gemini model from `agy models` and runs one bounded request using `agy --mode plan --sandbox --model <model> --print-timeout 180s --output-format json --print "<brief>"` after testing the flags. No automatic permission bypass. No direct write access to the main checkout. Keep a failure or timeout from blocking independent local work.
- Ask for an observation, exact source and pixel or line reference, confidence, other explanations and a way to disprove the observation. Withhold expected answers during independent reads. Compare each finding against originals and local tests. Record accepted and disputed observations with reviewer, model and input version. Two models reading one map still amount to one historical source.

## Acceptance test for the workflow

Start a fresh Codex chat on a clean checkout with “continue Sydney Atlas”. It should identify the correct branch, warn about the publishing route, recover the active task, explain what evidence would finish it, run the right checks and leave the next chat a reliable handoff. Repeat after a deliberately stale generated report in a disposable worktree. The check should catch the drift before a commit.

[Codex project instructions](https://developers.openai.com/codex/guides/agents-md/) · [Desktop worktrees](https://developers.openai.com/codex/app/worktrees/) · [Scheduled tasks](https://developers.openai.com/codex/app/automations/) · [Skills](https://developers.openai.com/codex/skills/)
