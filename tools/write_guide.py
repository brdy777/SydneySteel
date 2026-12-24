"""Generate the project guide and its decade table from the offline library."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
index = (ROOT / "data/library.js").read_text(encoding="utf8")
rows = json.loads(index.split("=", 1)[1].strip(";\n\r "))
local = [r for r in rows if r.get("file")]
maps = [r for r in local if r.get("scene")]
register = json.loads((ROOT / "data/acquisitions.json").read_text(encoding="utf8"))
excluded = sum(r.get("status") == "excluded" for r in register)
picks = [
    ("Pre-1900", "ns-5108-1", "Harbour before the works"),
    ("1900s", "ns-1289-1", "Whitney Pier blueprint"),
    ("1910s", "bi-91-609-22570", "Nail mill"),
    ("1920s", "bi-89-501-18696", "Troops and police at the strike"),
    ("1930s", "plan-1934", "Illustrated city plan"),
    ("1940s", "rcaf", "Victoria Park and the works from the air"),
    ("1950s", "ns-5092-1", "Aerial view with a handwritten year"),
    ("1960s", "bi-83-18-8318", "March of Concern"),
    ("1970s", "EPS1980", "Plant layout on PDF page 28"),
    ("1980s", "ns-1996-2", "Sydney and Glace Bay street plans"),
    ("1990s", "federal", "Federal survey covering several years"),
    ("2000s", "air-2006", "Mill site after closure"),
    ("2010s", "esaa-2012", "Cleanup comparison on PDF page 7"),
    ("2020s", "air-2024", "Open Hearth Park from the air"),
    ("Undated", "museum-mill-15", "Rail mill equipment"),
]


def matches(r, period):
    if period == "Undated":
        return r["start"] is None
    if period == "Pre-1900":
        return r["start"] and r["start"] < 1900
    start = int(period[:4])
    return r["start"] and r["end"] >= start and r["start"] <= start + 9


table = []
for period, uid, caption in picks:
    group = [r for r in local if matches(r, period)]
    source = next(r for r in group if r["id"] == uid)
    path = source["file"]
    assert (ROOT / path).is_file()
    if source.get("page"):
        path += f"#page={source['page']}"
    link = f"[{caption}]({path})"
    if source["start"]:
        link += f" · {source['date']}"
    count = sum(bool(r.get("scene")) for r in group)
    table.append(f"| {period} | {len(group)} | {count} | {link} |")

guide = f"""# Sydney Atlas

Explore Sydney, Cape Breton and its steelworks through the surviving photographs, plans and surveys. Choose a decade, read the source and save the references you want to use.

**On this Windows installation**, launch `runtime\\Sydney Atlas.exe`. The map, 3D view, scans and PDFs open inside one window. The runtime stays outside Git. From a source checkout with Node and npm installed, run `npm ci` followed by `npm start`. You can also open [index.html](index.html) in Chrome. The map needs WebGL. Only external collection links require internet access.

[Compare the 1900 plan with modern roads](alignment.html) · [Ashby street study](docs/ashby.html) · [Before and after](previews/AlignmentChanges.png) · [Registration notes](docs/ALIGNMENT.md)

![Library with the illustrated 1934 plan of Sydney](previews/Library.png)

## Choose material for a decade

1. In **Library**, choose a decade. The first view shows the {len(local)} local entries. Change **Local files** to **All sources** to include {len(rows)-len(local)} online records and research leads. Search for a subject or press **Ctrl+K**. The left and right arrows move between results.
2. Choose **Largest scans** to sort images by pixel count within the date groups. Use **1:1**, pan, zoom or rotate to examine details. Expand **Reference details** for credits, links, rights notes and alternate scans. PDFs open on the indexed page.
3. Bookmark a source. In **Selection**, add a note about what it establishes. For example, the 1942 aerial can help locate a wharf. The same image cannot establish when the wharf was built.
4. Filter **Selection** to the material you want. **Export JSON** saves the displayed records and notes. **Copy files** in the desktop app creates a new folder containing the local originals, related scans, available map features in GeoJSON and `selection.json`. Online references stay as links. Original data packages can span several years. The GeoJSON contains the selected map only.
5. For a mapped source choose **View map** or **Open map**. Use **Selected only** in **Map & 3D** to see which saved sources have map data. Select a feature to inspect it. **View source** returns to its reference.

Bookmarks and notes are saved separately in each app or browser profile. Export before moving to another machine or clearing local storage. [See the selection view](previews/Selection.png).

## Coverage by decade

The counts are local library records. The third column counts those you can open as interactive maps, including flat satellite and aerial imagery. A scan can be useful even when no one has placed it on a map. A date range counts in every decade it touches. The rows therefore overlap.

| Period | Local entries | Interactive maps | A place to begin |
| --- | ---: | ---: | --- |
{chr(10).join(table)}

A four-digit search such as `1955` matches records assigned to that single year. It omits approximate dates and ranges, including the 1952–1957 plan. A year can refer to a report, a survey, a photograph mount or a publication. Read the date label and caption before treating it as an observation. **Undated** keeps unknown dates separate.

## What the map can establish

![Steelworks and harbour from the multi-year federal survey](previews/Plant.png)

Each map opens one source at a time. There are {len(maps)-sum('bounds' in r for r in maps)} sets of mapped features and {sum('bounds' in r for r in maps)} images placed at their recorded bounds. Blank periods stay blank. The original plan can show proposals or approximate routes. A photographic index only lists coverage.

- **1988–1996** combines several federal inputs, including 1994 aerial photography. Rust-coloured roofs follow mapped polygons. Stack markers show recorded locations. Heights are illustrative.
- **23 April 2006** shows a partial tracing of one aerial image, including ten possible roofs. An absent trace cannot establish demolition. Switching between this view and the federal survey keeps the same camera.
- **2005–2013 roads** are grouped by each segment’s recorded source year. Each year is a partial set.
- **Undated** includes provincial and machine-detected footprints with mixed or unknown image dates. On flat plans, the 3D control only tilts the camera.

## Reference files

- [Source register](data/library.csv) has one row per record with dates, attribution, notes, original links, file locations and available dimensions or page numbers. [The app index](data/library.js) is generated from the same records.
- [Download inventory](data/acquisitions.json) tracks {len(register)} additional files with original download URLs and file hashes. The [new scans and reports](assets/archive/) are grouped by collection. Related versions share a library entry. The {excluded} scans linked by [Nova Scotia Archives record 1259](https://archives.novascotia.ca/maps/archives/?ID=1259) show Spry Harbour and 1769. They are excluded from Sydney results.
- The collection includes material from the [Beaton Institute](https://www.flickr.com/photos/beatoninstitute/albums/72157629957505393/), [Historic Nova Scotia](https://historicnovascotia.ca/items/show/112), [Nova Scotia Archives](https://archives.novascotia.ca/maps/archives/?ID=1289) and [Sydney Steel Museum](https://sydneysteelmuseum.ca/gallery/). These are local research copies. Check each source’s terms before publication or redistribution.

## Project workflow

Start with the [working instructions](AGENTS.md), [next task](docs/NEXT.md) and [reconstruction plan](docs/PLAN.md). The [workflow](docs/WORKFLOW.md) covers branches, checks and releases. See the [decision record](docs/DECISIONS.md) before revising historical assumptions.

The [1900 street comparison](alignment.html) opens separately. See the [method](docs/ALIGNMENT.md) and [accuracy report](data/alignment/report.md) for limits on placement.

## Rebuild and verify

The existing files are sufficient for an offline rebuild with Node and the Python dependencies installed. To collect newly listed material, optionally run `uv run --no-project --with pillow --with requests --with beautifulsoup4 --with pymupdf python tools/collect_sources.py` first. Inspect changed descriptions and dates in `tools/build_library.py` before rebuilding.

```sh
uv run tools/build_library.py
uv run --no-project python tools/write_guide.py
npm run check
npm run check:full
```

The browser checks use installed Chrome. The desktop check supplies a temporary folder in place of the native folder picker. `npm run previews` runs the browser checks and updates the screenshots. Run `npm run test:3d` for the [standalone steelworks comparison](preview3d.html) and `npm run test:alignment` for the 1900 overlay.
"""
if "--check" in sys.argv:
    if (ROOT / "README.md").read_text(encoding="utf8") != guide:
        sys.exit("Stale README.md. Run python tools/write_guide.py and review the result.")
else:
    (ROOT / "README.md").write_text(guide, encoding="utf8")
    print("Wrote README.md with", len(table), "coverage rows")
