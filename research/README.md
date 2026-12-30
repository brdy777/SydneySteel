# Sydney Archive Desk manual

Use **Start Atlas with Research.cmd** for paired review on `research/atlas-preview`. Keep the console open. Closing the Atlas ends the paired session. **Start Sydney Research.cmd** opens the standalone desk in a browser. On other platforms use `python3 research/paired.py` or `python3 research/serve.py`. The desk alone supports reviews and sketches. The Atlas tab requires the paired launcher.

See [installation](../README.md), [current investigation](../docs/NEXT.md) and [moving to another machine](CONTINUE.md). Use the complete repository. An early tools-only ZIP predates the paired editor and should never be extracted over a working checkout.

**Start with Victoria Park.** The first image is the dated 19 February 1942 exposure. Zoom in on the long buildings behind the trees. Hide the marks to check my first pass. Use **Evidence** for the open question and the park references on pages 1290 and 1293 of the directory. The restored version of this exposure cannot corroborate it independently.

## Review a photograph before mapping

**Compare streets.** In **Links** choose an Ashby comparison and click **Compare maps**. The scans open at the relevant blocks, even outside the library filters. Check the left and right dates beside the question. Scroll to zoom or drag each canvas independently. **Recenter both** restores both areas. **Fit** shows the entire left image. Double-click blank space to fit either scan. Save before switching sources. Opening a pair creates no marks, connections or Atlas changes. See [Ashby Corner](../docs/ASHBY.md).

**References** shows marks and decisions for the open image. In 1942 start with 6 and 7 on George Street. Click a row to zoom, hide marks to inspect, then drag in Pan or draw a point. Record the basis before choosing **Confirm** or **Reject**. Use **Pending** for uncertainty. Save before switching. Revisions and JSON exports retain notes.

**Choose map point** passes a confirmed point to Camera & Geometry. Click the map yourself. The resulting position is Proposed. A repeat visit locates the existing match. Moving, renaming, returning to Pending, rejecting or deleting that mark retires the old control as Superseded / Rejected. Check related sight lines separately. Freehand sketches and Objects confidence remain independent. No review action changes the Atlas.

**Open undated aerial** switches to the leaf-on view even with the 1900–1950 filter. Inspect reference 6 for a date clue, then check the yard, creek and steel plant independently. A correction in one image never moves a mark in the other.

## Follow an object across photographs

Open **Victoria Park and the steelworks** (19 February 1942), then **Objects**. Click mark 4 and use **Open mark 1** on the 1943 Point Edward entry. Compare only the distant skyline. The foregrounds differ. Try mark 3 in the aerial for a documentary lead, or mark 1 for the unresolved roof group.

1. Draw a mark or select one in Pan. Choose a **Shared object** from the collection, or **Create new object** and enter a distinctive name. Reuse the existing entry to keep one identity across images.
2. Check the mark number. Record what you can see, the confidence in the match and any document or map citation. Use **Rejected** to retain contrary evidence. Choose **Link mark** or **Update sighting**, then **Save** before navigating. Form text only enters the review when you link or update.
3. **Unlink** removes just that association. Unlink before deleting a mark. Removing the final sighting removes the object from the current list. Revision history retains saved versions. Older private reviews take priority over starter examples.
4. The list follows source dates. Each match carries its own confidence. A shared name supplies no coordinates, construction date or demolition date. Existing Evidence notes and Links remain independent. Export JSON includes saved sightings in each review.

## Camera & Geometry

Open a source, wait for the photograph and select **Camera & Geometry** above it. The photograph and north-up map pan and zoom independently. **Fit** resets the corresponding view. **Area** returns to the approximate neighbourhood. **Layers** controls opacity and the schematic 1934 plan, modern water, streets, rail, building outlines and metric grid. The references have different dates.

| Goal | Action |
| --- | --- |
| Propose a camera | **Place camera** on the map or **Copy review camera** from the Map tab. **Aim** toward a landmark. Bearing is clockwise from north. Set horizontal field of view only as a hypothesis. Height, pitch and roll are notes in this plan view. |
| Match a feature | **Link point** on the photo, then click the corresponding map point. Use **Pan** to select a numbered match. Name it and assign confidence. |
| Compare directions | With a camera set, click **Sight line** and a map target. **Ray to point** uses a selected linked control. Moving the camera changes the lines. Delete dependent lines before removing the camera. |
| Estimate dimensions | **Measure** two map locations for distance and bearing. **Footprint** takes at least three map corners and **Finish**. Avoid crossing edges. Area and perimeter are approximate. |
| Correct a drawing | **Undo** removes an unfinished corner or reverses a completed edit. **Redo** restores a completed edit. Escape cancels an active tool. Use **Locate** or **Delete** on the selected object. |

Finish or cancel a pending drawing before saving. **Save review** writes the review, including its sketch, to the local ledger. **Back to desk** can leave an unsaved draft. Save before switching sources. Use revision history for earlier saved states. Geometry undo is specific to the open dialog. No camera is solved automatically and no outline is transferred into the Atlas by saving.

## Preview a citation or subject pin

1. Select **Atlas** after the map loads. Set the year in the map. Choose **Pick a pin** for an approximate subject or **Pick a feature** for a uniquely identified named feature. Click in the Atlas or press Escape there to cancel.
2. Check the year, enter a place name and supporting observation, then **Preview**. **Clear preview** restores the previous view. Map references and undated sources are useful for comparison but cannot be applied as dated photographs.
3. **Apply to research copy** requires a matching preview, a date inside the photo range and a note. It replaces any prior observation for this source and year. The map reloads. **Undo** reverses the last matching applied edit if the file is unchanged. Stop and inspect the diff if another edit intervened.
4. Review `live-app/observations.js` for public suitability before committing. Atlas drafts expire when the desk closes. A review save, an Atlas apply and a Git push are three independent operations.

## One district at a time

1. Choose **Whitney Pier** and **Useful**. Select **Two boys pose next to steel-plant buildings on Victoria Road**. Wheel zooms, drag pans, double-click fits. **Expand** hides the side panels. **Original** opens the original local image. **1:1** uses one CSS pixel per source pixel.
2. In **Links**, compare the crest with **Whitney Pier Streets**. Look for a repeated roof sequence, pole spacing and an independent orientation clue. Compare the 1904 blueprint separately. The ground view may look up a side street. The plan alone cannot establish construction. The camera position remains open.
3. To chain images, mark a feature on each. Save records edits to both photographs together. Click once for a point, twice for an arrow or line, or click several corners and **Finish**. Choose a target under **Links**, choose both marks, explain what matches or conflicts and save. Incoming links appear automatically. Use **Open** to follow a link. Change the link on the original view. Remove any links before deleting their marks. A similar arch alone was insufficient to match the third gate photograph.
4. Use **Map** to inspect the mixed-date provincial reference. Select **Camera** or **Subject** before clicking a proposed point. Record the viewing direction and rationale separately. Points are in longitude, latitude. The initial view centre is a navigation aid. The desk does not compute a camera pose.
5. Try **Victoria Rd**, through **1912**, then **Only single residential overlaps**. Use **Locate** to inspect a point and its intersecting outline. **Use as lead** prepares an observation. Check the candidate against a dated photograph and directory evidence before adding it. Retain the source note if you replace the proposed property ID with a building ID.
6. In **Evidence**, reuse the same site and building ID across views of the same structure. Give a replacement its own version, even on the same parcel. The history lists the actual observations in source order, with undated items last. A clear later view of an empty site may bound removal after the last reliable sighting. Trees, cropped edges, missing records or missing photographs do not. Check address changes and different survey dates.
7. **Open questions** retains your district and opens all dates. Assign a question, save, then use **Task CSV** to export questions in the current results. The CSV includes archive references without images. Check rights, names and notes before sharing. No upload, messaging or automatic import occurs. Record returned evidence with its citation before resolving the question.
8. Next compare North End waterfront views, the Wentworth bridge approaches and the steel plant entrance. Keep areas independent. A photograph may cover several.

## Corrections and recovery

- **Active** hides unusable items. **Useful** shows Priority and Usable only. **Review** needs another look. **Reference** identifies plans and charts. **Unusable** lets you recover an excluded item. The 1900–1950 filter requires the full catalogue range to fit. **Overlap** includes ranges crossing a boundary. Check caption precision, including postmarks.
- **Hide Library** and **Hide Inspector** give the photograph more room. Drag a divider or focus it and use the arrow keys to resize. Double-click the divider to reset it. On the Map tab, **Larger map** expands the map.
- **How to mark** explains drawing. In Pan, drag a number to move a mark or a dot to reshape it. Click a number to select a link endpoint. Open a reference as the main photograph to delete its marks.
- **Save** or Ctrl+S saves a local revision. **Discard** reloads the last saved state. Open **Review → Revision history**, load a revision, inspect it and save to restore. Each save adds a new revision. Conflicting saves are rejected. Preserve unsaved notes separately before reloading a stale tab.
- For a review history backup, close the server and copy `runtime/research/reviews.sqlite` to safe local storage. Restore by closing the server, retaining a copy of the current database and putting the desired copy at that same path. Keep the matching catalogue and code revision. This file is outside Git. Do this before moving or removing a worktree. **Export JSON** saves the current catalogue and decisions, without images or earlier revisions. There is no JSON import.
- If an original fails verification, stop work on that source. Check its catalogue path and hash. Do not edit a scan to match an annotation. Marks use normalized coordinates on the original.

## Data and limits

The first visual pass used contact sheets of 206 locally registered photographs, aerials and postcards. Pilot views were inspected separately. The desk also indexes 27 map images. It omits satellites, PDFs, alternate scans and remote-only entries. Within 1900–1950 there are 21 priority, 15 usable, 13 review and 11 excluded photographic sources, plus 12 references. The other 11 overlapping photographic ranges require date checks. Scores and area assignments are editable research judgments.

**Load Sydney Property Data.cmd** is optional. It makes two public downloads. Other systems can use `python3 research/properties.py --download`. Save and refresh the viewer afterwards. New clones need to generate the comparison or restore a private snapshot. The server works offline and binds only to 127.0.0.1. The loader writes a replacement comparison only after both inputs pass checks. Keep a copy of `runtime/research/comparison.json` if an investigation depends on a specific snapshot.

| Source | First run | Interpretation |
|---|---:|---|
| [PVSC Residential Dwelling Characteristics](https://www.thedatazone.ca/d/a859-xvcs) | 7,311 rows | Sydney locality only. 661 missing years. 3,023 records across 3,016 accounts report a year through 1950. |
| [CBRM Building Footprints](https://www.thedatazone.ca/d/nmay-fksc) · [geometry layer](https://www.thedatazone.ca/d/sb2f-wrrc) | 22,693 features | Sydney area window. The municipal layer includes outbuildings, businesses and other uses. |
| Atlas modern reference and McAlpine’s 1907–08 directory | 150 directory observations | Modern roads aid navigation. Directory summaries give page references and historic street sequences. |

PVSC and Cape Breton Regional Municipality provide the public data under the Open Data & Information Government Licence for PVSC and participating municipalities. Check current source terms before reuse. Query URLs and response hashes are in the comparison file. The first run used hashes beginning fc41fd7aa9 and 77ce296e0b.

Only point-in-polygon overlaps are reported. Multiple hits, shared outlines, other uses and missing coordinates remain distinct. A parcel point may fall in a yard. No nearest-building snapping is performed. On Victoria Road, 63 dwelling records through 1912 yielded 12 single residential overlaps, 50 misses and one other use. A modern overlap and assessment year cannot establish that a particular roof or footprint existed in 1912. These records omit many demolished buildings. No demolition or construction dates are inferred automatically.


## Troubleshooting

If the Atlas tab is missing, reopen with the paired launcher. If applying is disabled, check the branch, source dates, evidence and preview. If a review is missing, check which checkout owns the database before saving anything. For checks and handoff see [the test matrix](../docs/WORKFLOW.md) and [the recovery guide](CONTINUE.md).
