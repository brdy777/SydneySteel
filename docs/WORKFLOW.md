# Developer notes

The owner opens **Start Sydney Atlas.cmd**. Electron runs the map locally. Saving a loaded style, script or dataset refreshes that window. The year, camera and palette persist. The launcher needs no build server. A fresh development checkout needs Node and `npm ci` once.

## Where changes belong

- Work in `live-app` for the desktop window, controls, rendering, dated geography and place evidence. Shared source selection lives in `src/atlas-scenes.js`. Historical originals are in `assets`. The local register and processed layers are in `data`. The older screens under `project/research` are outside the app.
- Edit source records or their generator. Rebuild the library with `uv run tools/build_library.py` when its inputs change. Rebuild inferred survey labels with `uv run tools/geography_view.py` after changing the relevant road sources. Generate the short owner guide with `python tools/write_guide.py`.
- Leave the early coordinate grid and archived comparisons alone during normal development. Retain the source observations so specific features can be corrected later.

## Verification and delivery

Run `npm run check` for documentation, register integrity, shared water, dated places and streets. Run `npm test` for the offline desktop app and saved-file refresh. Inspect changed map views and date boundaries. Before integration run `npm run check:full`, which includes the desktop test and an isolated rebuild. GitHub checks are manual. The local pre-commit hook checks an isolated staged snapshot.

Review `git diff --cached` and `git diff --cached --check` for named task paths. Keep test runs and commits separate. Fast-forward local integration only after reviewing the combined changes. Do not release local research history. Keep remote settings and push guards intact.
