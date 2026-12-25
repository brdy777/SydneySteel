# Development and handoff

Use **Start Atlas with Research.cmd** for the paired application or **Start Sydney Atlas.cmd** for the map alone. See [setup](../README.md) and [private data transfer](../research/CONTINUE.md). Electron runs the map locally. Saving a loaded style, script or dataset refreshes that window. The year, camera and palette persist. The launcher needs no build server. A fresh development checkout needs Node and `npm ci` once.

## Where changes belong

- Work in `live-app` for the desktop window, controls, rendering, dated geography and place evidence. Shared source selection lives in `src/atlas-scenes.js`. Historical originals are in `assets`. The local register and processed layers are in `data`. The active Archive Desk is in `research/`. See [architecture](ARCHITECTURE.md) before editing storage or the desktop bridge.
- Edit source records or their generator. Rebuild the library with `uv run tools/build_library.py` when its inputs change. Rebuild inferred survey labels with `uv run tools/geography_view.py` after changing the relevant road sources. Edit `tools/write_guide.py` and regenerate the root README with `python tools/write_guide.py`. Never patch the generated output by hand.
- Leave the early coordinate grid and archived comparisons alone during normal development. Retain the source observations so specific features can be corrected later.

## Documentation at every checkpoint

Read [NEXT](NEXT.md) before work. Update the current source, last result, uncertainty, next action and private dependencies whenever the investigation changes. Keep historical detail in [decisions](DECISIONS.md) and the backlog in [the plan](PLAN.md). Review the [research method](RESEARCH.md), [manual](../research/README.md), architecture and launch instructions against changed behavior. Record what was tested and what remains unverified in the handoff. Avoid saving a moving branch hash as the current version inside its own commit.

## Verification and delivery

Run `npm run check` for documentation, register integrity, shared water, dated places and streets. Run `npm test` for the offline desktop app and saved-file refresh. Inspect changed map views and date boundaries. Before integration run `npm run check:full`, which includes the desktop test and an isolated rebuild. GitHub checks are manual. The local pre-commit hook checks an isolated staged snapshot.

### Test matrix

Run from the repository root. Use the checked-out research branch for the paired test. A new desktop install needs `npm ci`. The full rebuild uses `uv`. For the two browser tests install Playwright and its Chromium browser in an isolated Python environment, or use an installed Chromium on PATH. The geometry test also detects Edge on Windows.

| Command | Coverage |
| --- | --- |
| `python tools/write_guide.py --check` | Generated README agrees with the generator |
| `python tests/workflow.py` | Broken documentation link rejection |
| `python research/catalog.py` | Original image hashes and classification inventory |
| `python research/test_research.py` | Desk data and revision checks |
| `node research/test_changes.cjs` | Edit restrictions, year-specific observations, stale writes and undo |
| `python research/check_ui.py` | Desk comparison, revision restore, evidence and exports |
| `python research/check_geometry.py` | Synthetic camera, linked point, ray, measurement, outline, undo, export and reopen on the 1942 source |
| `python research/check_pair.py` | Temporary Git clone, paired windows, preview, apply and exact undo |
| `npm run check:full` | Map checks, reproducible data rebuild and Electron regression |

The full map check does not run the research tests. Run relevant rows separately. A headless environment may need a virtual display or a graphical desktop for Electron. Stop test processes and identify any untested paths. Test geometry uses disposable data and cannot establish historical facts.

## One GitHub workflow for desktop and cloud

Use **research/atlas-preview** for daily Atlas and Archive Desk work. The editor permits writes only there. **atlas/integration** is the tested default branch. **feature/historical-street-alignment** is a historical checkpoint. Leave **gh-pages** alone.

1. Before switching machines, finish and sync the current checkpoint. On the other machine inspect `git status -sb` and `git worktree list`, then `git fetch origin --prune`. With a clean checkout, use `git switch research/atlas-preview` and `git pull --ff-only`. Never overwrite pending work.
2. Review named changes, stage only intended files and inspect `git diff --cached` and `git diff --cached --check`. Run the relevant tests and read the results. Commit in a separate step.
3. After each reviewed commit run `python tools/sync.py` from the root. This explicit command fast-forwards a clean checkout or pushes the current reviewed commit to the same branch on GitHub. It verifies GitHub, the upstream and HEAD. It stops on divergence. Preserve both histories and review conflicts if blocked.
4. Before handing off, confirm a clean `git status -sb` and matching `git branch -vv`. After a full check, fast-forward integration to the reviewed work and sync it too. No forced updates or automatic site deployments.

Use one active writer per branch. For genuinely parallel work, branch from the current GitHub tip, use a distinct `work/<topic>` and sync the new branch immediately. Every worktree follows the same rule. If a cloud environment cannot push, report it before closing and preserve its files and commits.

For a clean integration checkout, fetch origin, confirm the reviewed research tip and run `git merge --ff-only origin/research/atlas-preview` on `atlas/integration`. Sync and compare both remote hashes. If either branch moved unexpectedly, reassess before integrating. Never use a reset to resolve divergence. Keep the default branch available for fresh workspaces.

For fresh clones use the HTTPS origin `https://github.com/brdy777/SydneySteel.git`. Run `python tools/check.py --install-hooks` and optionally configure `git config --local alias.sync "!python tools/sync.py"` (use single quotes in interactive Bash). Then `git sync` is the shortcut. Keep the publication guard active. The helper pins authorization to one destination and commit. It never stages, commits or force-pushes.

Review every outgoing commit for public suitability. The helper blocks common sensitive paths but cannot detect every secret. Do not publish raw archives, personal exports, credentials, profiles or review databases. Applied map observations are tracked in `live-app/observations.js`. Back up the ignored `runtime/research` folder privately with the app closed. Git does not synchronize unsaved edits or private reviews.
