# Sydney Atlas · Cape Breton, Nova Scotia

Launch **runtime/Sydney Atlas.exe** on Windows. The desktop app reads studio.html directly. The folder button reveals this project. No server, Python or build step is required to explore it. Internet access is needed for external links and on-demand Wikimedia previews.

## Explore the map

1. Choose Steel Plant or Sydney at the upper left. Both use the same coordinates. Each remembers its own position, layers and year. Choose Places on the left rail to move to a saved view.
2. Open Years. Pick a redrawn dataset or use the bottom slider. The year on the bottom is your request. The badge on the map gives the source period. Jump buttons are shortcuts. Space plays the selected milestones. The camera stays put.
3. Open Style. Colour, Archive, Night and Blueprint are presets. Change individual swatches for a custom palette shared by both projects. Choosing another preset resets the swatches. Detailed adds roof shadows, Flat removes them and Overview also omits points in the Points, Stacks and Industry layers and hides power infrastructure. Layer switches determine which records are enabled for export.
4. Photos plots indexed locations. Check the date filter. All dates includes undated material. A marker can represent a subject, address or camera position. Enable heritage sites separately. In Assets, use the collection list, search, stars and thumbnail size. Items open in centre tabs. Pop out opens the system viewer. Drag the panel edges to resize or double-click to reset.
5. Compare puts another reconstruction on the right with Show on right. Drag the handle. For imagery choose a registered source, or Years → Compare on map for the selected year's satellite scene. Use Map only to clear. Click the left map to inspect a feature. Ctrl K searches the project. F frames the selection.
6. Export saves the rendered map as PNG or left-hand geometry as GeoJSON. In view includes entire paths intersecting the view or whose bounds overlap it. Enabled layers exports the whole study area. Source keys and dates matter when reusing these files.

## Historical streets

Sydney defaults to **Dated streets** for new views. Existing saved views keep their date mode. Choose it beside the timeline in either project. It keeps the period base but shows historical streets only when the source identifies the selected year. It uses the mixed modern layer from the 2024 index onward. **Strict dates** also limits the base map and hides modern streets. Empty streets mean a gap in the evidence.

- The [1900 plan](https://archives.novascotia.ca/maps/archives/?ID=1265), August 1934 illustrated plan (Beaton Institute bi-map-216) and [1978 street map](https://archives.novascotia.ca/maps/archives/?ID=1966) supply 50, 37 and 152 street segments respectively. Positions and names are approximate. Select a street to see its source and open the scan.
- **Period map** and **Closest date** show reference streets between surveys. The badge gives the street source independently of the base. The [1952–57 plan](https://archives.novascotia.ca/maps/archives/?ID=1639) supplies 150 segments. The 1994 index uses mixed 1988–96 federal vectors. These sources cannot establish a specific year for each road. The right comparison pane shows the explicitly selected reference map.
- For 2005–13, the date on each CanVec segment identifies its source. The 2006 aerial adds seven approximate routes. Reference views retain earlier CanVec observations through 2023 and omit known overlaps with the aerial. Missing and removed roads are possible. A dated observation alone cannot establish construction or closure.

### Check a street against the original

Choose **Street sources** on the map or in the Inspector. The same reader opens from the 3D preview. In a comparison of two reconstructions, choose **Left sources** or **Right sources**. Changing the source in the reader leaves the map and timeline in place.

- Select a street on the map first to highlight its segment in orange. The skeleton shows the entire extent of the selected source. Digital road layers link to their provider or source ZIP.
- The 1900, [1934](https://archives.novascotia.ca/communityalbums/capebreton/archives/?ID=741), 1952–57 and 1978 plans and the 2006 aerial open beside the skeleton. The skeleton faces north. The original keeps its own orientation. Zoom and drag each pane separately, then use **Fit** to reset.
- Use **Trace** on the 1934 plan and 2006 aerial to see the recorded linework over the original. The other plans have no stored pixel traces. In years with missing evidence a notice identifies the reference layout.

[See George Street on the 1934 plan](previews/Street-sources-1934.png)

## 3D plant

Open **3D** in the header. MapLibre GL JS 5.24.2 runs locally with the federal map, including surrounding streets. Choose **Full site** for an overview or **Works history** to follow a zone from 1987 to 2000. Only the zones change. Buildings and streets stay on the 1994 base. Heights are illustrative. A browser with WebGL support is required.

## What exists

| Map index | Records | What the map can show |
|---|---:|---|
| 1900 | 64 | Partial town and waterfront tracing |
| 1934 | 47 | Illustrated plan with streets, docks, rail and harbour |
| 1952–57 | 153 | Partial central street network indexed under 1955 |
| 1978 | 155 | Street map and shoreline |
| 1994 | 3,808 | Federal 011K01 vectors with mixed 1988–96 lineage. The working plant boundary contains 142 records including 29 stack points. Connected roofs are generalized. |
| 2006 | 132 | 36 imagery records and 96 reference road segments dated 2005–06 |
| 2008 | 21 | Survey pins and areas. Registration is approximate. One candidate check differs by about 56 metres. |
| Modern | 29,233 | Mixed provincial data and 10,661 machine-detected footprints from a 2019 file. Points are off initially. 2024 is an index year. |

Closest date reuses nearby data, including the 1994 set for 1987–2001. Strict dates limits the base to the listed historical index years or the 1952–57 range. It excludes the modern composite. It cannot establish each feature's operating dates. The 2008 reference switch and photo locations are independent. Empty areas are unknown. In particular, the modern city and closure years are incomplete.

The 154 local assets include 43 Landsat scenes for 1984–2026 and 11 Sentinel-2 scenes for 2016–26. Years prefers Sentinel when both exist. These are rendered RGB extracts for broad land changes. Check clouds and scan gaps, especially 2012. The 1942 original and restoration show one exposure. The 333 indexed locations are separate from the local asset count.

## Add features through code

Use **src/features.js** for additions. The desktop watches src and reloads about a second after a save. Ctrl R reloads other data changes. Desktop shell changes take effect on relaunch. Display preferences are stored in the local application profile. Source and map data live in this folder.

Add GeoJSON Feature objects to window.datedFeatures in longitude, latitude order (WGS84). Use Point, LineString or closed Polygon geometry. Each properties object needs a unique key, name, src set to PROJECT, source citation with page or sheet, note describing confidence, and integer from and to years inclusive. Use an existing group such as Buildings, Rail, Streets, Docks, Industry, Stacks or Water. Set site true for steel plant roofs. Keep single observations to one year until continuity is established. The array starts empty. These records render in both projects and both comparison panes. For corrections to a base record, change the appropriate generator and preserve the original evidence. Avoid double drawing the same feature.

- src/map.js handles geometry, rendering, picking and date selection. src/styles.js controls palettes and Years. src/compare.js renders a second map.
- project/projects.js defines views. data/Source-register.csv is the initial register. project/references.js adds later sources. data/scenes.js and data/sentinel.js record imagery IDs, dates, links and render requests. assets holds local research copies.
- tools/register.py and extract.py process geographic inputs. early.py and after.py hold interpretation points. scenes.py, sentinel.py and commons.py fetch remote records. Python dependencies include Pillow, NumPy, pyproj, pyshp, Shapely 2 and requests. Regeneration can overwrite outputs. The full acquisition pipeline has not been retested from a clean machine.
- Tests use Playwright Core with installed Chrome. Run `npm ci` to install locked dependencies, then `npm test`. Tests use an isolated browser profile and write screenshots to the ignored `.test-previews/` folder. Run `npm run previews` to deliberately refresh tracked screenshots. Set `ATLAS_PREVIEWS` to override either output folder. The Windows runtime is local and ignored by Git. Preserve it when copying the folder.

## Research priorities

1. Resolve individual halls and sidings. The Nova Scotia Archives inventory identifies 1987 SNC/DRAVO Stage II volume 4 in 1992-244/013 - 05 and 1994-004/014 - 05. See assets/records.pdf pages 10 and 16. Obtain the sheets, equipment list and revisions. Check Beaton Institute MG 14.206, finding aid 117, against assets/cbu.pdf page 148. The historic drawing vaults and photo database are leads. Current custody remains unverified.
2. Identify original 1994 NRCan flight and frame numbers from sheet 011K01. Search Nova Scotia's 1975 orthophoto index and the 1957 fire insurance atlas revised in 1969. Acquire the key sheet and correction slips. Separate planned works from as-built evidence.
3. Register each sheet in NAD83 UTM zone 20N using stable intersections outside altered shorelines. Reserve independent control points, document residuals in metres and inspect local distortion. Split features only where geometry or dated evidence changes. Reconcile the 1987–88 coke closure discrepancy before assigning an exact end date.
4. Extend outward from the mills to Whitney Pier, downtown, Ashby and Sydney River. Check civic addresses against directories, newspaper notices and dated photographs. Test each dated addition before, during and after the supported period in both project views.

Credits include NRCan, Service Nova Scotia, Nova Scotia Archives, Sydney Steel Museum, Build Nova Scotia, Historic Nova Scotia, Beaton Institute, Donald MacLeod Collection, Wikimedia contributors, USGS Landsat and modified Copernicus Sentinel imagery via Microsoft Planetary Computer. Contains information licensed under the Open Government Licence – Nova Scotia. Microsoft Canadian Building Footprints are under ODbL. Review individual source terms before redistributing images or derived data. The application uses Leaflet, Lucide and Electron.
