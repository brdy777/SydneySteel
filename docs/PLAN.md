# Sydney Atlas reconstruction plan

Build a map of Sydney, Cape Breton, that can show the best supported state of each place for a chosen year. Use a single connected geography with dated changes. Preserve enough evidence for a researcher to reproduce a placement and challenge it. Keep the public map easy to explore.

[Working agreement](WORKFLOW.md) · [Next task](NEXT.md) · [1900 comparison](../alignment.html) · [Method](ALIGNMENT.md) · [Measurements](../data/alignment/report.md)

## 1. Establish the 1900 reference

The first local comparison is available for review. The existing Atlas, earlier street interpretations and source library remain separate. Do not merge the fitted positions into the historical layers without checking the following steps.

- Preserve the original [Nova Scotia Archives plan](https://archives.novascotia.ca/maps/archives/?ID=1265), credit, reference V7 240 Sydney, scan dimensions and checksum. Check the legend, seams, scale, date and labels. Separate proposed streets and property divisions from recorded streets. Record pixel positions against the uncropped source.
- Use the provincial road network to locate plausible surviving junctions. Confirm names, aliases, bearings, adjoining blocks and centre lines. Exclude unstable shores, filled land, moving tracks, altered junctions and uncertain industrial structures from the fit. Do not evaluate the map with earlier traces snapped to modern roads.
- Measure in metres in NAD83 / UTM zone 20N. Exchange coordinates as longitude and latitude. Use the web map projection for display and a nearby metric origin for later 3D. Keep source pixels, transformation settings, matched coordinates and reasons for exclusions available.
- Compare simple transformations with a smooth local adjustment. Use only fitting points to choose the model. Reserve roughly a quarter of the observations and report their median, root-mean-square and worst gap by district. Check distortion by removing controls, withholding entire streets and eventually whole blocks. Add new checks when changing the model after inspecting errors.
- Inspect downtown, North End and Victoria Park, Whitney Pier, Ashby, the works, Muggah Creek, the harbour and Sydney River separately. Track the area covered by each observation. Show uncertainty beyond nearby evidence. A good downtown match cannot establish accuracy at the plant.
- Use provisional review bands. Below 5 m may support street work with corroboration. At 5–10 m verify the block. At 10–20 m use approximate positions. Above 20 m use context only and investigate large discrepancies. A property corner requires a measured plan and a separate assessment even when street errors are small.

**Next review** — follow up the [second registration](JUNCTIONS.md) and [the Ashby, Brooklands and Colby study](ASHBY.md). Check Dodd by the former station next, then obtain independent survey points around the plant and harbour. Seek offline Registry of Deeds plans or on-site fire insurance plates for Ashby lot boundaries when archival access permits. Preserve the first run for comparison.

## 2. Build a short historical sequence before scaling up

**Downtown, 1900–1916.** Begin at Charlotte and Dorchester. Trace only supported street sections, plot boundaries and buildings. Compare before and after the [1901 fire](https://historicnovascotia.ca/items/show/25). Use directories, street photographs and the [April 1916 Dorchester](https://archives.novascotia.ca/maps/archives/?ID=1362) and [South Charlotte](https://archives.novascotia.ca/maps/archives/?ID=1361) plans. Use written dimensions to check scale. Keep the dates of surveys, publication, construction and occupancy distinct. Produce a block view for each supported year with a reason for each change.

**Whitney Pier.** Compare the [1904 blueprint](https://archives.novascotia.ca/maps/archives/?ID=1289) with the 1900 sheet and later observations. Check the described James Street route and dimensions against surviving cross streets. Test whether the route was proposed, built, renamed or removed before connecting it to a modern segment.

**Steelworks, 1900–1907.** Compare the plant plan, construction photographs, the circa 1903 view and the 1907 insurance detail. Track proposed, under construction, built, operating, idle, altered, closed and removed independently. Establish industrial survey ties before drawing individual mill footprints. Reconstruct shoreline, creek channels and fill by period. Treat the terrain as dated evidence too.

## 3. Catalogue and acquire evidence

Keep originals organised by collection and stable source ID. Add searchable tags for district, year or range, medium and usefulness. Include maps, insurance sheets, blueprints, aerials, street scenes, exterior details, plant interiors, equipment, reports and directories. Keep interiors available for later modelling while excluding them from searches for outdoor placement unless they provide a useful sightline.

For each acquisition record the institution, reference, link, page, rights, local path, date basis, coverage and checksum. Preserve unavailable leads and access restrictions. Download permitted originals once, detect duplicates by hash and retain alternate attributions. Keep cleaned copies, transcriptions, alignment outputs and redrawn vectors linked to the original. Verify small labels and dimensions manually. Do not overwrite a scan or manufacture missing detail.

| Period or source | Intended use and limit |
| --- | --- |
| Circa 1890 harbour, 1900 plan, 1903 view | Identify early changes, proposed layouts and broad industrial context |
| 1904 blueprint, 1907 insurance detail, 1916 frontage plans | Validate block dimensions, streets, construction and addresses |
| 1934 illustrated plan | Recognise features and relationships. Check distances separately |
| 19 February 1942 aerial | Test wharves, roof outlines, tracks and water edges against other evidence |
| 1952–1957 plan | Keep the source range until a more specific observation is found |
| 1978 schematic, 1979 layout in EPS1980 page 28, 1980 street plans | Compare street segments visually, trace changes and verify plant functions |
| 1988–1996 federal data, 1994 aerial inputs | Retain individual observation dates when available |
| 2006 aerial and later cleanup records | Check survival and removals. A missing roof trace alone proves nothing about demolition |
| Provincial road network, mixed-date topography | Locate surviving features and test geometry. Never use these alone to date a historical feature |

Prioritise full fire insurance coverage, including the [Western Libraries catalogue](https://dev.lib.uwo.ca/collections/fireinsuranceplans/novascotia.html), [McAlpine directories](https://archives.novascotia.ca/directory/contents/), the [steel corporation drawing inventory](https://archives.novascotia.ca/lists/sydney-steel-corporation-records.pdf), municipal surveys, aerials, railway and harbour plans, dated newspapers and exterior photographs. Check availability and reproduction terms before claiming access. An inventory entry is a lead.

## 4. Store history by feature and observation

Prototype in a spatial database such as GeoPackage, editable in QGIS. Generate small static map bundles for offline Electron and browser use. Keep input records human-reviewable and test a round trip before migrating existing layers.

- Assign permanent identities to places, buildings, street segments and structures. Version geometry, name, use, occupancy, materials, height and appearance separately. Split streets at real changes. Treat Great George and George as a name-history question wherever a segment is matched.
- Record each observation with date precision, exact page or pixel region, source, interpretation, location error, author and confidence. Link registration versions and transformation parameters. Keep rejected alternatives and unresolved conflicts.
- Store exact changes with a start and exclusive end when known, including finer dates where supported. Use earliest and latest possible dates for uncertain changes. A building visible in 1934 and 1938 has two observations. A continuous 1934–1938 lifetime is an inference. Evidence of absence in 1942 brackets removal only if the source clearly covers the site.
- Keep proposed, disputed, observed, inferred and unknown states separate. Allow a confirmed view and an optional reconstruction view. Existence, position and appearance can have different confidence. Later discoveries should revise one feature without duplicating the whole decade.
- Generate a year report covering sources used, what each contributed, direct and inferred features, changes since the previous year, precision, conflicts and gaps. A year without a new observation should say so. Avoid silently carrying a modern street or building backwards in time.

## 5. Make the map the main experience

Keep MapLibre and the current compact layout where useful. Open on the map. Preserve Library, Selection, notes, copy and exports as secondary research tools. Remove All Dates and the source selector from the main map. Keep the standalone comparison as an alignment tool. Avoid live imagery.

Use decade navigation with exact year selection, keeping camera and selection when time changes. The sidebar handles neighbourhoods, place search, layers and evidence filters. The bottom panel shows the selected place, changes, confidence and coverage for that year. Offer optional evidence links later. Use a consistent historical style across sheets. Add modern context only by explicit choice. Import additional Sydney objects when they answer a specific question.

## 6. Progress from accurate footprints to a walkable scene

Use one coordinate system across the timeline, 2D map and 3D scene. Validate footprints and ground levels first. Add approximate volumes with visible uncertainty, then roof forms, stack heights, windows, materials, tracks and details supported by photographs. Existing illustrative heights need independent measurements. Use camera matching against dated views to check proportions. Keep evidence for every version of a model.

Use MapLibre extrusion for broad coverage and introduce detailed Blender or GLB assets and a 3D renderer where appropriate. Load by area and level of detail. Begin with one street and one plant structure. Add street-level movement only when placement and scale survive comparisons from several viewpoints.

## 7. Definition of a completed area

Every displayed feature can explain why it appears in that year and where it came from. Check disconnected streets, duplicate identities, invalid geometry, dates, conflicting versions, shoreline conflicts, historical names, missing assets, source coverage and accidental modern backfill. Verify year changes, 2D and 3D agreement, offline use and performance. Keep a visual comparison and measurement report. Record uncertainty, open work and the next best source before expanding.
