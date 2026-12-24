# Reading the 1900 comparison

[Open the offline comparison](../alignment.html) · [Downtown preview](../previews/Alignment1900.png) · [City preview](../previews/AlignmentCity.png) · [Measurements](../data/alignment/report.md) · [Every junction](../data/alignment/residuals.csv)

The sepia layer is a north-up registration of the [Plan of Sydney, Cape Breton, 1900](https://archives.novascotia.ca/maps/archives/?ID=1265). The blue lines are modern road centres. Teal lines give modern coastal context. The map opens downtown. Drag or use the arrow keys with the canvas focused. Scroll or use the zoom buttons. Switch between layers, adjust road opacity or use Swipe to move the dividing line. Open the checks list to inspect the largest offsets first.

## Comparing revisions

The viewer opens on the [local revision](../data/alignment/v2/report.md). Change Revised fit to First fit to compare both at the same scale and position. Choose Street checks, then High St × Whitney Ave or Gunn St × French St to reproduce [this comparison](../previews/AlignmentChanges.png). The 15 original checks and eight tentative matches are listed separately. A tentative label means even the street correspondence needs review.

[Investigation](JUNCTIONS.md) · [Original measurements](../data/alignment/report.md) · [Comparison table](../data/alignment/v2/comparison.csv)

[Ashby comparison](ashby.html) · [Interpretation](ASHBY.md). Choose **Street checks** then **Inspect nearer branch** to see a separate candidate on the revised fit. The two unlikely Hospital matches remain in the original comparison sets.

## Inputs

- Nova Scotia Archives Map Collection, V7 240 Sydney, Nova Scotia. [Local original](../assets/1265.jpg), 2953 × 2083. Full source coordinates increase right and down from the upper left. The registration preserves the original file and all printed proposals and annotations. The working derivative is for review. Check reproduction rights before public distribution.
- [Nova Scotia Road Network](https://data.novascotia.ca/d/484g-adjn), dataset update timestamp 1796474066 (5 December 2026 UTC) from [metadata](https://data.novascotia.ca/api/views/484g-adjn). This date applies to the dataset. Individual segments have different revision dates. [Frozen subset](../data/alignment/roads.json) stores segment ID, street and line vertices in longitude and latitude rounded to seven decimal places. Includes unnamed roads and paths. Contains information licensed under the [Open Government Licence – Nova Scotia](https://novascotia.ca/opendata/licence.asp).
- [Existing provincial data](../data/modern.js), mixed dates. Only coast multiline features are drawn. Shoreline was excluded from the fit. No live imagery or previous snapped historical street traces are used.

For a future refresh use the following query parameters against `https://data.novascotia.ca/resource/484g-adjn.json`. Check pagination and data changes. Preserve the original snapshot for benchmarking.

```
$select=the_geom,street,roadsegid,date_rev,feat_desc
$where=intersects(the_geom,'POLYGON ((-60.23 46.105,-60.135 46.105,-60.135 46.185,-60.23 46.185,-60.23 46.105))')
$order=roadsegid
$limit=20000
```

For each returned row, emit one JSON array `[roadsegid, street or empty string, line]` per coordinate line in the geometry, retaining order and rounding each coordinate. This snapshot contains 3,757 lines. The browser bundle also contains the projected lines so opening from disk requires no server.

## Measurements and assumptions

[Observations](../data/alignment/points.csv) are manually read intersections at the estimated centrelines of the printed road corridors. The source coordinates deliberately retain the original rotation. The named modern roads must share a vertex. Where two adjacent junction nodes represent the same crossing, average their metric positions after checking their separation. The script rejects ambiguous matches spread over 8 metres on either axis. Each row records whether it fits or checks the transformation.

The downtown grid, North End bend, repeated Whitney Pier cross streets and diagonal Ashby grid were matched by labels and neighbouring street order. Great George was paired with George. North and South sections of Bentinck and Charlotte use their modern names. For Whitney Pier, the road towards Low Point was paired with Victoria Road and the route towards Lingan with Lingan Road. These are correspondence hypotheses. The same name or route can conceal grade, width or alignment changes. The High and Whitney check is the only reserved Ashby junction. The unusual 1900 Prince and Inglis identification in the previous local work was excluded because its precise historical crossing is unclear.

The fit compares rotation plus uniform scale and shift, a general linear stretch and shift, and several smooth local warps called thin plate splines. Each fit point is omitted in turn and predicted from the others. The model with the smallest combined root-mean-square error from this exercise is used. The reserved checks are excluded from all fitting and model selection. The report also shows alternative models on those same checks. RMS gives larger misses more weight. Median describes the middle observation.

The raster uses a grid with cells roughly eight original pixels across. Each triangle is checked for a reversed or collapsed orientation and sampled onto a two-metre grid. [World file](../data/alignment/plan.wld) uses NAD83 / UTM zone 20N, EPSG 26920. Assign that CRS explicitly when importing if necessary. The viewer converts the road and scan positions to the same output pixels. Raster interpolation and line widths affect appearance. Numeric offsets use unrounded transformed points.

## Where to be cautious

The reserved junctions sample already recognisable street grids. Several share the same streets and lie between controls, particularly on Laurier. They cannot establish a citywide error bound. The leave-one-out result is more sensitive to sparse areas. Buller at Kitchener has high influence. The plant, harbour, far outskirts and edges lack independent validation. Warping may absorb actual historical change. A blue line without an old counterpart might represent later construction, omission or an entirely different path.

Review the [three junctions](JUNCTIONS.md) before further changes. Where an observation changes after seeing a residual, retain the first run and create a new validation set. Test whole blocks, local survey dimensions and industrial references before using this for individual footprints.

## Reproduce

Use Node with the repository dependencies installed, locally available Chrome and uv. The Python script declares its own numerical dependencies. From the project root run each command separately.

```sh
uv run tools/align1900.py
uv run tools/revise1900.py
uv run tools/ashby.py
node tests/alignment.cjs --previews
```

The first command reads the preserved inputs, generates the report, table, world file and viewer data, and invokes the local Chrome renderer in tools/warp1900.cjs. The second builds the local correction using the same renderer and checks both grid origins and dimensions. The third computes the separate Ashby study. The last checks both offline views and saves four screenshots. Omit `--previews` for a read-only viewer test. No change to the Atlas entry point is required.
