# Sydney Atlas decisions

## Survey changes and street review

The [comparison](../data/roadReview.csv) covers 1,748 NTDB street records. Each row gives a survey key, possible name, matching source keys, CanVec segment candidates, the first display year fully superseded and the first survey vertex in longitude and latitude. Blank fields mean unresolved. The generator compares the original traces before display adjustments. The 1934 illustration is context for 1951. No separate 1951 survey was used.

A candidate requires a generic road at least 28 m long with at least 80% inside one named CanVec corridor (16 m tolerance). The earlier same-name tests require at least 65% overlap within 32 m. They give 280 leads on the illustration, 654 on [1952–57](https://archives.novascotia.ca/maps/archives/?ID=1639) and 660 on [1978](https://archives.novascotia.ca/maps/archives/?ID=1966). The latter two share 644 matches across 168 names. Their traces sometimes share the same geometry, so these are not independent surveys of precise positions. A separate column flags 11 Welton candidates along the identical Grand Lake trace. The review is stricter about ambiguous later names than the existing map labels. No proposed names or dates are applied from this table.

From 1997 through 2025 retain NTDB roads as dated context. Compare each straight portion with available CanVec lines within 12 m and 30 degrees in either direction. Once over 65% is covered, show only uncovered stretches longer than 12 m until those too are replaced. The limits are display choices. Short gaps, offset intersections and parallel routes still need inspection. Source dates do not establish construction, closure or removal. The desktop omits the 2006 aerial study overlay and no longer suppresses roads underneath it. The archived source is unchanged. The mixed-date provincial network remains separate in 2026.

## 24 December 2026 · One map through time

The desktop map is the product. Earlier instructions to finish survey comparisons or wait for a separate review are retired. The window refreshes on saved changes. Dark is the default, with alternate palettes and 3D available in place.

## What a year means

A year selects the best available reference and dated observations. Show the reference date when reusing an older map. Survey ranges stay ranges. A point locates a site approximately. Only recorded shapes can supply a building outline. The first or last appearance in the data does not by itself give a construction or removal date.

Prefer photographs and records of what existed. Legacy city sheets supply provisional background where coverage is thin. A proposed layout cannot establish what was built. Treat 1900 industrial outlines and symbols as approximate, particularly where construction was underway.

## Continuity and corrections

Use the 1988–96 federal water features as a working reference across the timeline. This choice prevents shifts between differently drawn maps. It does not establish that the entire shoreline stayed fixed. Keep original observations and add local exceptions when supported. Keep inferred street names separate from the original unnamed lines. Do not snap all roads to present-day positions.

Earlier map research remains available locally. The original and revised scans in the data archive are working copies of the same historical source. Neither is a separate application or a newer historical date. The viewer uses a precomputed coordinate grid for the early traces.

## Local use

GitHub is the source for handoffs. Use research/atlas-preview for ongoing paired development. Fast-forward atlas/integration after full verification. The public site uses gh-pages. Keep it separate from development pushes and preserve local originals and push guards.

## Early street alignment in the live map

Apply inferred street positions after calculating historical features from their original pixels. Preserve keys, names, original evidence, date gates and separate arms across Victoria Road. Use provincial centre lines between selected junctions when the 1952–57 reference supports the correspondence. Retain the original line when no continuous route is available. Small gaps on four named corridors and adjustments to adjacent junctions are explicit in the display rules.

The 1934 reference persists through 1951. The provincial data mixes capture dates and cannot establish historical existence, exact historical endpoints or current conditions.

## Wentworth Park, 1978–87

Use the bridge and junctions shared by the 1952–57 plan and 1988–96 federal survey to infer the route past the duck pond. Adjust only the schematic records for Esplanade, Kings Road, Byng Avenue, Crescent Street and Alexandra Street. Preserve the Argyle junction and the southern section of Kings Road. This is a display correction. Exact road geometry during this interval remains uncertain.

## Paired research and historical geometry

The Atlas remains the map. The separate Archive Desk can run alongside it so the source image stays visible while selecting a place. The camera, the photographed subject and the location of a visible feature answer different questions. Store them separately. Camera angles and outlines in Camera & Geometry are working hypotheses. Only an explicit reviewed action can change the Atlas observation file.

The 1942 Victoria Park review is the active investigation. Keep the four pilot marks available across clones. An independently dated view is still needed to test orientation. The 1934 drawing is context and the modern reference mixes dates. Neither supplies a wartime footprint by itself.

## Continuity between workspaces

GitHub carries the reviewed code, starter records, documentation and published observations. Private revisions and property snapshots travel separately. Record public findings and open questions in [the handoff](NEXT.md) before changing workspaces. Preserve original sources and separate recovered code history from the earlier cloud checkpoint names. See [recovery details](../research/CONTINUE.md).
