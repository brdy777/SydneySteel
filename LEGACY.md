# Sydney Atlas

**[Open Sydney Atlas](https://brdy777.github.io/SydneySteel/)** · [Explore the 3D steel plant](https://brdy777.github.io/SydneySteel/preview3d.html)

Sydney Atlas is an interactive historical map of **Sydney, Cape Breton, Nova Scotia**. Explore the city and its steelworks from 1900 to the present. Trace a street back to an original plan, compare the mill site before and after closure, or follow the rail lines from the harbour into the plant.

![Sydney Atlas with the 1994 steelworks on the left, the 2006 site on the right and the Inspector open](previews/Compare.png)

*The same stretch of Muggah Creek in two reconstructions. Drag the divider in the app to compare the mill buildings, rail lines and roads.*

## Open the atlas

Use the links above to explore the atlas in your browser. For an offline copy, [download the published branch](https://github.com/brdy777/SydneySteel/archive/refs/heads/3d-steelplant.zip), extract it and **open `index.html` in Chrome**. Keep the folders together. The atlas opens locally without a server, build step or Python installation.

**On Windows**, if your copy includes `runtime/Sydney Atlas.exe`, double-click it. The packaged runtime is excluded from Git. To run the Electron desktop app from a checkout, use Node.js 22.12 or later and npm in the project folder.

```sh
npm ci
npm start
```

The maps, scans, local image collection and 3D preview work offline. External archive records and on-demand Wikimedia previews need internet access. The 3D view requires WebGL.

## Three places to start

### Compare the steelworks in 1994 and 2006

1. Choose **Steel Plant** at the upper left. Open **Places → Steelworks** and set the timeline to **1994**.
2. Open **Compare**, select **2006 · roads 2005–06** and choose **Show on right**. Drag the divider across the mill. The left side follows the timeline while the right side stays on the chosen map.
3. Click a roof, stack or rail line on the left. The **Inspector** shows the source, measurements where available and notes about what the record establishes.
4. For a different view of the site, choose **Years → Compare on map** to see the selected year's satellite image. Choose **Map only** to clear the comparison.

[View the steelworks map](previews/Steel.png) · [See a Landsat comparison](previews/Years.png)

### Find George Street on the 1934 plan

1. Switch to **Sydney** and choose **Years → 1934 · illustrated plan**.
2. Press **Ctrl+K**, search for `George St` and choose the street from the results.
3. Open **Street sources** on the map or in the Inspector. Look for the orange line in both panes.

![George Street highlighted in orange on the reconstructed network and the original 1934 illustrated plan of Sydney](previews/Street-sources-1934.png)

The street skeleton faces north. The original keeps its printed orientation. Zoom and drag each pane independently, then use **Fit** to reset. **Trace** overlays the recorded lines on the [1934 plan](https://archives.novascotia.ca/communityalbums/capebreton/archives/?ID=741) and the 2006 aerial. The other scans support side-by-side comparison. Digital road layers link to the provider or source download.

When comparing two reconstructions, use **Left sources** and **Right sources** to check each side without moving the map.

### Compare the steelworks in 3D

Open **3D** in the header or open `preview3d.html` directly. Choose **1994** or **2006** at the bottom to switch scenes without moving the camera. Choose **Compare** to see 1994 on the left and 2006 on the right. Drag the divider or focus it and use the arrow keys. Pan, zoom or rotate on either side to move both views together.

![Oblique 3D view of the steel plant, rail lines, works zones and surrounding city streets](previews/3d.png)

**Full site** frames the works. **Top** looks straight down. Orange roofs come from the federal survey indexed under 1994. Teal shapes represent ten possible roofs traced from the 2006 aerial photograph. The traces cover only part of the site. A missing shape alone cannot establish demolition. Heights are illustrative, and point symbols give approximate locations.

On the 1994 map, select **Works history → Coke batteries** and change **Works zones** from **1987** to **1989** to **2000**. This separate date changes the study zones and notes while keeping the survey underneath. In **Compare**, these zones appear only on the left.

## Reading the timeline

**The timeline shows the year you asked for. The map badge shows the evidence available.** Streets and the base map can have different dates. For example, the plan indexed under 1955 covers 1952–57. Choose **Period map** to see its 150 street segments. **Dated streets** leaves them out because the plan cannot pin them to 1955 alone.

| Mode | What appears |
| --- | --- |
| **Dated streets** | A period base with streets documented in the selected historical year. Sydney starts here. From 2024 onward the atlas uses the mixed modern layer. |
| **Period map** | The preceding mapped period, with the federal survey used for 1987–2001. Steel Plant starts here. Earlier street records can remain visible as references. |
| **Closest date** | The nearest available historical base, which can be later than the selected year. Streets follow their own source dates. |
| **Strict dates** | Historical bases only for matching index years or the 1952–57 range. Streets require same-year evidence. The mixed modern base is hidden. |

A blank area can mean missing evidence or a hidden layer. A line on a plan shows that the source recorded a route. Its construction date, closure date and exact alignment may still be unknown.

## Explore the collections

| Open | What you can do |
| --- | --- |
| **Places** | Jump to Whitney Pier, the rail mills, the harbour or downtown. Sydney and Steel Plant each remember their own map position, year and layers. |
| **Layers** and **Style** | Isolate railways, buildings, stacks or water. Switch between Colour, Archive, Night and [Blueprint](previews/Style.png). Custom colours apply across both projects until you choose a preset. |
| **Photos** | Browse 333 indexed locations, filter by year and switch heritage sites on separately. A marker may identify a subject, address or camera position. |
| **Assets** | Search 154 local items, including photographs, plans, reports and satellite images. Star favourites and switch between the map and documents in tabs. |
| **Research** | Look up the source register, engineering records, finding aids and outstanding research questions. |
| **Export** | Save the rendered map as PNG or export the left map's features as GeoJSON. **Enabled layers** covers the study area. **In view** keeps whole features, including paths that extend beyond the screen. |

Drag a panel edge to resize it or double-click the edge to reset it. Use **Ctrl+K** to search, **F** to frame a selection, **Space** to play or pause the timeline and **?** for help. Choose **Zoom 1987–2000** to step through the final steelmaking years one year at a time.

<details>
<summary><strong>Map coverage and source dates</strong></summary>

Counts describe the reference datasets. The active date mode, layers and overlays affect what you see.

| Map index | Records | Coverage |
| --- | ---: | --- |
| [1900](https://archives.novascotia.ca/maps/archives/?ID=1265) | 64 | Town and waterfront, including 50 street segments |
| [1934](https://archives.novascotia.ca/communityalbums/capebreton/archives/?ID=741) | 47 | Illustrated plan with 37 street segments, harbour, railway and wharves |
| [1952–57](https://archives.novascotia.ca/maps/archives/?ID=1639) | 153 | City plan indexed under 1955, including 150 street segments |
| [1978](https://archives.novascotia.ca/maps/archives/?ID=1966) | 155 | Street map with 152 street segments and shoreline |
| 1994 | 3,808 | Federal sheet 011K01, compiled from 1988–96 sources. The plant boundary contains 142 records, including 29 stack points. |
| 2006 | 132 | 36 aerial interpretations and 96 reference road segments dated 2005–06 |
| 2008 | 21 | Survey points and areas. Alignment is approximate. One candidate check differs by about 56 metres. |
| Modern | 29,233 | Provincial data and 10,661 machine-detected building footprints from a 2019 file. The atlas indexes this mix under 2024. |

**Roads.** The CanVec extract contains 2,408 segments with source dates from 2005–13. Reference views retain earlier observations through 2023 and omit known overlaps with the seven routes traced from the 2006 aerial.

**Photographs.** The 1942 aerial and its restoration show the same exposure. Treat them as a single observation.

**Satellite imagery.** The library includes 43 Landsat scenes from 1984–2026 and 11 Sentinel-2 scenes from 2016–26. **Years** prefers Sentinel-2 when both are available. Clouds and scan gaps can obscure changes, especially in 2012.

**Plant history.** The 1979 layout, the federal survey and the works zones interpreted from the 2006 assessment describe different things. A mapped stack alone cannot establish whether a furnace was operating. Connected roofs may represent multiple halls.

</details>

## Working on the atlas

<details>
<summary><strong>Run the tests and refresh screenshots</strong></summary>

Install Chrome and run `npm ci` once in the project folder. The browser tests use Playwright Core with an isolated profile.

| Command | Result |
| --- | --- |
| `npm test` | Runs the viewer, timeline, layout, street, source reader and 3D checks. Screenshots go to the ignored `.test-previews/` folder. |
| `npm run previews` | Runs the suites and refreshes the generated screenshots in [previews](previews/). |

Set `ATLAS_PREVIEWS` to override the output folder for either command. The Electron app reloads when files in `src/` change. Reload for data changes and relaunch for desktop shell changes.

</details>

<details>
<summary><strong>Add a documented feature or correct a map</strong></summary>

Add a GeoJSON Feature to `window.datedFeatures` in [src/features.js](src/features.js). Use WGS84 longitude, latitude coordinates and a Point, LineString or closed Polygon.

| Property | What to supply |
| --- | --- |
| `key`, `name`, `group` | A unique key, a readable name and an existing layer such as `Buildings`, `Rail`, `Streets` or `Docks` |
| `src`, `source`, `note` | Set `src` to `PROJECT`, cite the source with its page or sheet, and describe confidence and uncertainty. |
| `from`, `to` | Inclusive integer years. Keep a single observation to one year until continuity is established. |
| `site` | Set to `true` for steel plant roofs. |

Check the feature before, during and after its supported dates in both projects and comparison panes. For a correction to an existing record, update its generator and preserve the original evidence to avoid drawing it twice.

- [Map rendering and date selection](src/map.js) · [Comparison](src/compare.js) · [Street sources](src/street-sources.js) · [Project views](project/projects.js)
- [Data preparation scripts](tools/) process the scans, geographic data and imagery. Python dependencies vary by script and include Pillow, NumPy, SciPy, pyproj, pyshp, Shapely 2 and requests. Regeneration can overwrite outputs. The complete acquisition pipeline remains unverified on a clean machine.
- [Landsat records](data/scenes.js) and [Sentinel-2 records](data/sentinel.js) document the imagery dates and scene identifiers.

</details>

<details>
<summary><strong>Open research questions</strong></summary>

- **Mill halls and sidings.** Look for the 1987 SNC/DRAVO Stage II volume 4 drawings, equipment list and revisions. The [Nova Scotia Archives inventory](assets/records.pdf) lists 1992-244/013 - 05 and 1994-004/014 - 05 on pages 10 and 16. Check Beaton Institute MG 14.206, finding aid 117, in the [collection guide](assets/cbu.pdf) on page 148. Current custody remains unverified.
- **Earlier street layouts.** Look for the 1975 provincial orthophotos and the 1957 fire insurance atlas revised in 1969, including its key sheet and correction slips. Check Whitney Pier, downtown, Ashby and Sydney River against directories, newspapers and dated photographs.
- **Survey accuracy.** Identify the original 1994 air photo flight and frame numbers for sheet 011K01. Align additional sheets in NAD83 UTM zone 20N using stable junctions away from altered shorelines. Reserve independent checkpoints and record errors in metres.
- **Operating dates.** Distinguish proposed works from completed construction and reconcile the conflicting 1987–88 coke closure dates.

</details>

## Sources and reuse

Start with the [source register](data/Source-register.csv) and [additional references](project/references.js). The atlas draws on Natural Resources Canada, Service Nova Scotia, Nova Scotia Archives, the Beaton Institute, Sydney Steel Museum, Build Nova Scotia, Historic Nova Scotia, the Donald MacLeod Collection and Wikimedia contributors. Satellite material includes USGS Landsat and modified Copernicus Sentinel imagery via Microsoft Planetary Computer.

Contains information licensed under the Open Government Licence – Nova Scotia. Microsoft Canadian Building Footprints are under ODbL. Check individual source terms before redistributing scans, photographs or derived data.

Built with [Leaflet](vendor/LICENSE), [Lucide](vendor/icons-license.txt), [MapLibre GL JS](vendor/maplibre/LICENSE.txt) and Electron.
