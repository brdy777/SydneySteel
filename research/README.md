# Sydney archive desk

Open **Start Sydney Research.cmd** beside the normal Atlas launcher. Windows needs Python 3.10 or newer and a browser. On Linux and macOS run `python3 research/serve.py` from the atlas checkout. Leave the terminal open while working. Close it to stop the local server.

If using the tools-only ZIP, extract its two launchers and the research folder beside the existing assets and data folders. Keep any existing runtime folder. The tools read the local catalogue and originals in place. The archive, reviews and property data are excluded from that ZIP.

**Start with Victoria Park.** The first image is the dated 19 February 1942 exposure. Zoom in on the long buildings behind the trees. Hide the marks to check my first pass. Use **Evidence** for the open question and the park references on pages 1290 and 1293 of the directory. The restored version of this exposure cannot corroborate it independently.

## One district at a time

1. Choose **Whitney Pier** and **Useful**. Select **Two boys pose next to steel-plant buildings on Victoria Road**. Wheel zooms, drag pans, double-click fits. **Expand** hides the side panels. **Original** opens the original local image. **1:1** uses one CSS pixel per source pixel.
2. In **Links**, compare the crest with **Whitney Pier Streets**. Look for a repeated roof sequence, pole spacing and an independent orientation clue. Compare the 1904 blueprint separately. The ground view may look up a side street. The plan alone cannot establish construction. The camera position remains open.
3. To chain images, mark a feature on each and save each view. Click once for a point, twice for an arrow or line, or click several corners and **Finish**. Choose a target under **Links**, choose both marks, explain what matches or conflicts and save. Incoming links appear automatically. Use **Open** to follow a link. Change the link on the original view. Remove any links before deleting their marks. A similar arch alone was insufficient to match the third gate photograph.
4. Use **Map** to inspect the mixed-date provincial reference. Select **Camera** or **Subject** before clicking a proposed point. Record the viewing direction and rationale separately. Points are in longitude, latitude. The initial view centre is a navigation aid. The desk does not compute a camera pose.
5. Try **Victoria Rd**, through **1912**, then **Only single residential overlaps**. Use **Locate** to inspect a point and its intersecting outline. **Use as lead** prepares an observation. Check the candidate against a dated photograph and directory evidence before adding it. Retain the source note if you replace the proposed property ID with a building ID.
6. In **Evidence**, reuse the same site and building ID across views of the same structure. Give a replacement its own version, even on the same parcel. The history lists the actual observations in source order, with undated items last. A clear later view of an empty site may bound removal after the last reliable sighting. Trees, cropped edges, missing records or missing photographs do not. Check address changes and different survey dates.
7. **Open questions** retains your district and opens all dates. Assign a question, save, then use **Task CSV** to export questions in the current results. The CSV includes archive references without images. Check rights, names and notes before sharing. No upload, messaging or automatic import occurs. Record returned evidence with its citation before resolving the question.
8. Next compare North End waterfront views, the Wentworth bridge approaches and the steel plant entrance. Keep areas independent. A photograph may cover several.

## Corrections and recovery

- **Active** hides unusable items. **Useful** shows Priority and Usable only. **Review** needs another look. **Reference** identifies plans and charts. **Unusable** lets you recover an excluded item. The 1900–1950 filter requires the full catalogue range to fit. **Overlap** includes ranges crossing a boundary. Check caption precision, including postmarks.
- **Save** or Ctrl+S commits the current review locally. **Discard** reloads the last saved state. Open **Review → Revision history**, load a revision, inspect it and save to restore. Each save adds a new revision. Conflicting saves are rejected. Preserve unsaved notes separately before reloading a stale tab.
- For a complete backup, close the server and copy `runtime/research/reviews.sqlite` to safe local storage. Restore by closing the server, retaining a copy of the current database and putting the desired copy at that same path. Keep the matching catalogue and code revision. This file is outside Git. Do this before moving or removing a worktree. **Export JSON** saves the current catalogue and decisions, without images or earlier revisions. There is no JSON import.
- If an original fails verification, stop work on that source. Check its catalogue path and hash. Do not edit a scan to match an annotation. Marks use normalized coordinates on the original.

## Data and limits

The first visual pass used contact sheets of 206 locally registered photographs, aerials and postcards. Pilot views were inspected separately. The desk also indexes 27 map images. It omits satellites, PDFs, alternate scans and remote-only entries. Within 1900–1950 there are 21 priority, 15 usable, 13 review and 11 excluded photographic sources, plus 12 references. The other 11 overlapping photographic ranges require date checks. Scores and area assignments are editable research judgments.

**Load Sydney Property Data.cmd** is optional. It makes two public downloads. Other systems can use `python3 research/properties.py --download`. Save and refresh the viewer afterwards. This checkout already has the comparison. The server works offline and binds only to 127.0.0.1. The loader writes a replacement comparison only after both inputs pass checks. Keep a copy of `runtime/research/comparison.json` if an investigation depends on a specific snapshot.

| Source | First run | Interpretation |
|---|---:|---|
| [PVSC Residential Dwelling Characteristics](https://www.thedatazone.ca/d/a859-xvcs) | 7,311 rows | Sydney locality only. 661 missing years. 3,023 records across 3,016 accounts report a year through 1950. |
| [CBRM Building Footprints](https://www.thedatazone.ca/d/nmay-fksc) · [geometry layer](https://www.thedatazone.ca/d/sb2f-wrrc) | 22,693 features | Sydney area window. The municipal layer includes outbuildings, businesses and other uses. |
| Atlas modern reference and McAlpine’s 1907–08 directory | 150 directory observations | Modern roads aid navigation. Directory summaries give page references and historic street sequences. |

PVSC and Cape Breton Regional Municipality provide the public data under the Open Data & Information Government Licence for PVSC and participating municipalities. Check current source terms before reuse. Query URLs and response hashes are in the comparison file. The first run used hashes beginning fc41fd7aa9 and 77ce296e0b.

Only point-in-polygon overlaps are reported. Multiple hits, shared outlines, other uses and missing coordinates remain distinct. A parcel point may fall in a yard. No nearest-building snapping is performed. On Victoria Road, 63 dwelling records through 1912 yielded 12 single residential overlaps, 50 misses and one other use. A modern overlap and assessment year cannot establish that a particular roof or footprint existed in 1912. These records omit many demolished buildings. No demolition or construction dates are inferred automatically.

## Diagnose by phase

The local branch is `research/historical-reconstruction`, based on `f5138c2`. Each phase is one commit. Use `git show <revision>` to inspect it. For regression checks use a fresh detached worktree with a temporary review database. Preserve the active checkout and personal data.

| Phase | Commit | Check first |
|---|---|---|
| 1 · Inventory | 243bb77 | Run `python research/catalog.py`. Verify hashes, coverage and classifications. |
| 2 · Property comparison | b3c781b | Check source counts, locality, missing coordinates, holes and shared outlines. |
| 3 · Corrections | 6b73e1c | Run `python research/test_research.py`. Confirm stale edits fail and prior versions restore. |
| 4 · Local desk | ac4c21f | Run `python research/check_ui.py` with Playwright and Chromium. It uses temporary decisions. |
| 5 · Evidence review | cf737e7 | Check the gate target, timeline, property filter, export titles and optional loader. |
| 6 · Handoff | Current guide | Run the preceding checks and `npm run check:full`. Inspect changed paths before any integration. |

The research branch stays local. Only independently reviewed observations should be considered for a separate atlas change. Keep private decisions, personal assignments, raw downloads and archive originals out of releases.
