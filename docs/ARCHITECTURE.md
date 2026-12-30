# How Sydney Atlas works

The desktop map can run alone. Paired mode adds an Archive Desk window and a private review database. The two windows exchange selections and previews through Electron. The map does not read the review database.

## Follow a photograph

1. **Launch.** [The paired launcher](../research/paired.py) starts [the desk server](../research/serve.py) on a loopback port, sets `SYDNEY_DESK_PORT` and starts Electron with a separate profile. [The desktop entry point](../live-app/main.cjs) opens the map. [Window management](../research/windows.cjs) arranges the desk to its right on sufficiently wide displays. On smaller displays the windows can overlap. The map's **Archive desk** button brings it forward.
2. **Load.** [The catalogue](../research/catalog.py) joins image records with [screening decisions](../research/screening.csv). [The ledger](../research/ledger.py) starts with [pilot annotations](../research/pilots.json) and overlays local revisions. The desk loads the latest records via `/api` and images by catalogue ID. `/save` checks the submitted revision and appends a new one. A stale save must be reconciled.
3. **Investigate.** [The viewer](../research/viewer.js) handles image marks, linked sources, comparisons and evidence. [Map tools](../research/map.js) provide location and property context. [Geometry](../research/geometry.js) keeps an optional versioned sketch in the review. Selected reference layers load on demand.
4. **Preview.** [The preload bridge](../research/preload.cjs) connects the desk to [map picking](../live-app/pair.js). [The viewport](../live-app/viewport.js) combines dated geography, historical places, adjusted streets and [archive observations](../live-app/archive.js). A draft temporarily replaces any saved observation for the same source and year. Clearing restores the prior map view.
5. **Apply.** [The writer](../research/changes.cjs) checks the branch, source, date, bounds and file version. The paired bridge requires the previewed proposal. The writer saves the prior bytes and updates [observations.js](../live-app/observations.js). A changed source blocks stale writes or undo. The desktop watcher reloads the map. A Git commit and sync remain separate steps.

## Reference review

Optional checks bind decisions and notes to mark IDs within one source. Missing checks mean Pending. References copies a confirmed image point into a proposed geometry control with a sourceMark. The ledger checks identity, point equality, uniqueness and confirmation. Corrections detach and retire the previous control. Freehand geometry is independent.

## Shared objects

The Objects tab groups optional `objects` entries by stable ID across current reviews. Each entry binds a source-local mark to a shared name and ID, with its own confidence, observation and citation. The ledger checks mark references, duplicate pairs and name consistency inside the save transaction. The index uses the latest reviews and open drafts. Restoring one review changes only its sightings. No object link writes to the Atlas.

## Storage and recovery

| Where | Contents | Travels with Git |
| --- | --- | --- |
| `data/` and `assets/` | Registered sources, dates, credits, local originals and map data | Tracked material only |
| `research/screening.csv` and `research/pilots.json` | Initial classifications, marks, links and questions | Yes |
| `runtime/research/reviews.sqlite` | Local review history, assignments and geometry | No |
| `runtime/research/comparison.json` | Optional generated property comparison | No |
| `runtime/research/changes/` | Previous observation files and undo stack | No |
| `runtime/research/profile/` | Per-machine Electron settings and view | No |
| `live-app/observations.js` | Explicitly applied citations and approximate subject points | After commit and push |
| Unsaved review and Atlas draft | In-memory edits | No |

Sketch version 1 stores a camera with a longitude/latitude point or no location, bearing, horizontal field of view and optional height, pitch and roll. Each object records a kind, name, confidence and map points. A control also has a normalized photograph point. Pre-geometry reviews remain valid. A sketch has no automatic path to a map footprint.

For a new machine follow [the transfer checklist](../research/CONTINUE.md). To diagnose a missing feature, check the branch, selected year, source ID, local revision and applied observation separately. Use [the test matrix](WORKFLOW.md) before changing a stored format.
