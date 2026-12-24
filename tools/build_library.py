# /// script
# requires-python = ">=3.12"
# dependencies = ["pymupdf==2.3", "pillow==13.0.0"]
# ///
"""Build the offline reader and the portable source register from the same records."""
from collections import Counter
import csv
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
NSA = "https://archives.novascotia.ca/"
GEO = "https://nsgiwa.novascotia.ca/arcgis/rest/services/BASE/"
CANVEC = "https://ftp.maps.canada.ca/pub/nrcan_rncan/vector/canvec/archive/canvec_archive_20130515/"
TERMS = "Local research copy. Check source terms before publishing."
rows = []


def read(name):
    return json.loads((DATA / (name + ".js")).read_text("utf8").split("=", 1)[1].strip(";\n\r "))


def add(uid, title, kind, date, credit, url, note, file="", *, basis="", scene="", also=(),
        links=(), rights=TERMS, page=None, point=None, bounds=None):
    """The date field is intentionally independent of title, URLs and file names."""
    years = [int(s) for s in re.findall(r"\b(?:17|18|19|20)\d{2}", date)]
    if re.fullmatch(r"\d{4}s", date):
        years.append(years[0] + 9)
    if not basis:
        if not years:
            basis = "Undated"
        elif date.startswith("c."):
            basis = "Approximate"
        elif len(years) > 1:
            basis = "Date range"
        elif kind == "PDF":
            basis = "Report year"
        else:
            basis = "Dated"
    row = dict(id=uid, title=title, kind=kind, date=date or "Undated", basis=basis,
               start=min(years) if years else None, end=max(years) if years else None,
               credit=credit, url=url, note=note, rights=rights.strip())
    if scene:
        row["scene"] = scene
    if bounds:
        row.update(scene=uid, bounds=bounds)
    if point:
        row["point"] = point
    if links:
        row["links"] = list(links)
    if file:
        target = ROOT / file
        row.update(file=file, bytes=target.stat().st_size,
                   sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        if also:
            row["also"] = list(also)
        if target.suffix in (".jpg", ".png"):
            with Image.open(target) as image:
                row["width"], row["height"] = image.size
                image.verify()
        if target.suffix == ".pdf":
            with pymupdf.open(target) as doc:
                row["pages"] = len(doc)
                row["page"] = page or int(url.split("#page=")[1] if "#page=" in url else 1)
                assert 1 <= row["page"] <= len(doc), target
    rows.append(row)


catalog = {r["Key"]: r for r in read("catalog")}
refs, leads = json.loads(subprocess.check_output([
    "node", "-e", "global.window=global;require('./project/references.js');"
    "process.stdout.write(JSON.stringify([references,leads]))"
], cwd=ROOT))
url = lambda key: catalog[key]["URL"]
use = lambda key: catalog[key]["Research use"]
ref = {file: (link, note) for _, file, _, note, link in refs}

# Dated plans and their derived geometry stay linked. Never use the modern harbour
# or roads to fill gaps in early sheets. A range is one observation.
for key, title, date, note in [
    (1265, "Town and waterfront", "1900", "Plan of Sydney. The works symbols may include proposals. Check the original before inferring construction."),
    (1639, "City of Sydney", "1952–1957", "One plan spanning six years. The former 1955 index was a filing convention."),
    (1966, "Sydney street plan", "1978", "Street map with schematic junctions. Distances and shoreline positions are approximate."),
]:
    add(f"plan-{key}", title, "Map", date, f"Nova Scotia Archives · map {key}",
        f"{NSA}maps/archives/?ID={key}", note, f"assets/{key}.jpg", scene=f"plan-{key}",
        also=["data/early.js", "data/streetAtlas.js", "data/terrainAtlas.js"])
add("plan-1934", "Illustrated plan of Sydney", "Map", "1934", "Beaton Institute · bi-map-216",
    url("S02"), "August 1934. The artist adjusted distances to fit landmarks. Use the plan for routes and relationships.",
    "assets/beaton1934.jpg", scene="plan-1934", also=["data/beatonAtlas.js"])
add("charlotte", "South Charlotte Street", "Map", "1916", "Nova Scotia Archives · map 1361",
    NSA + "maps/archives/?ID=1361", "A. C. Thompson property, 10 April 1916.", "assets/1361.jpg")
add("coke", "Coking plant under construction", "Map", "1900", "Nova Scotia Archives · F/239",
    url("S01"), "Design drawing of oven banks and tracks. Verify completion separately.", "assets/plan.jpg",
    basis="Construction plan")
add("federal", "Steelworks and harbour", "Data", "1988–1996", "Natural Resources Canada · NTDB 011K01",
    leads[5][3], "The federal survey combines several years. The 1994 air photos are one input. A stack symbol does not establish operation.",
    "assets/nt.zip", scene="federal", also=["data/historic.zip", "data/historic.js"], basis="Multi-year survey")
add("topo", "Sydney topographic sheet", "Map", "1994–2000", "Natural Resources Canada · 011K01, edition 6",
    leads[6][3], "General detail from 1994, roads revised in 1996, names and boundaries in 2000. Published in 2001.",
    "assets/period.png", also=["assets/topo.zip", "assets/legend.png", "assets/overview.png"], basis="Map revisions")
add("air-2006", "Mill site after closure", "Aerial", "2006-04-23", "Service Nova Scotia · 1:2,000",
    GEO + "BASE_NSODB_2k_WM84/MapServer",
    "All 12 index tiles give 23 April 2006. Ten possible roofs were traced. Missing traces alone cannot establish demolition.",
    "assets/ortho2.jpg", scene="air-2006", also=["data/ix4", "data/after.js"])
add("air-2024", "Harbourside and Open Hearth Park", "Aerial", "2024", "Service Nova Scotia · 1:10,000",
    GEO + "BASE_NSODB_10k_WM84/MapServer", "The four provincial index tiles list 2024. Individual building dates remain unknown.",
    "assets/ortho.jpg", also=["data/ix0"], bounds=[[46.14, -60.20900748], [46.166, -60.16999252]])
add("survey", "Harbourside monitoring plan", "Map", "2008", "SLR · drawing 1",
    url("S04"), "Study areas and labelled locations. One tentative control point differs by 56 m. Boundaries are approximate.",
    "assets/survey.png", scene="survey", also=["assets/plan.png", "data/survey.zip", "data/survey.js"], basis="Survey program")
for i in (1, 2):
    add("north-" + str(i), "Harbourside looking north · " + str(i), "Aerial", "", "Build Nova Scotia",
        url("S28") + "photo-gallery/", "After redevelopment. Capture date unverified.",
        "assets/North" + ("" if i == 1 else "2") + ".jpg")
add("rcaf", "Victoria Park and the steelworks", "Aerial", "1942-02-19",
    "Royal Canadian Air Force · Donald MacLeod Collection, 11-4 (1.1)", ref["r42-1.jpg"][0],
    "The steelworks lie across Muggah Creek, above the barracks. The restored version is the same exposure.",
    "assets/r42-1.jpg", also=["assets/r42-3.jpg"])
for file, title, date, creator in [
    ("almon1903.png", "Cokeville housing", "c. 1903", "Almon"),
    ("goad1907.png", "Rail mill detail", "1907", "Goad"),
]:
    add(file[:-4], title, "Map", date, creator + " · reproduced by E. C. Beaton", ref[file][0],
        ref[file][1], "assets/" + file)
for file, title, date, credit, key, page, scene, also in [
    ("EPS1980", "Steel plant layout and sampling stations", "1979", "Environment Canada · EPS 5-AR-80-5", "", 28, "layout", ["data/epsAtlas.js"]),
    ("CBCL1999", "Muggah Creek site assessment", "1999", "CBCL / CRA · 98628B", "", 49, "", []),
    ("history", "Whitney Pier housing", "1996", "Elizabeth Catherine Beaton", "", 150, "", []),
    ("cbu", "Beaton Institute manuscript guide", "", "Cape Breton University", "", 148, "", []),
    ("steel", "Steel Project documentation", "", "Oral History Forum", "", 3, "", []),
    ("archive", "Plant architecture and drafting records", "", "Archivaria · Elizabeth Beaton", "", 2, "", []),
    ("records", "Sydney Steel drawing inventory", "1972–1991", "Nova Scotia Archives", "S10", 10, "", []),
    ("works", "Harbourside groundwater report", "2008", "SLR · published February 2009", "S04", 8, "", []),
    ("modern", "Open Hearth Park monitoring", "2021", "Dillon · groundwater program", "S05", 20, "", []),
    ("panel", "Tar ponds cleanup proposals", "2006", "Joint Review Panel", "S06", 41, "", ["data/worksAtlas.js"]),
]:
    link, note = (url(key), use(key)) if key else ref[file + ".pdf"]
    if file == "records":
        note = "Drawing references on pages 10 and 16. This is an inventory. The original engineering sheets are outstanding."
    if scene == "layout":
        note = "June 1979 site diagram, published in 1980. Page 28 shows schematic blocks and sampling stations. No measured heights."
    add(file, title, "PDF", date, credit, link.split("#")[0] + "#page=" + str(page), note,
        "assets/" + file + ".pdf", page=page, scene=scene, also=also,
        basis={"EPS1980": "Survey date", "records": "Holdings range", "works": "Survey program"}.get(file, ""))
museum_copies = {"ns-5142-1": 10, "nsis-09706": 15, "nsis-11422": 25}
for i in range(1, 73):
    if i in museum_copies.values():
        continue
    item = catalog[f"M{i:02}"]
    date = item["Date or scope"]
    add(f"museum-{i}", item["Item"].split(" • ")[-1], "Photo", date if date.isdigit() else "",
        "Sydney Steel Museum · gallery " + str(i), item["URL"],
        "Gallery order is not chronological. " + ("Year supplied in the caption." if date.isdigit() else "Use for visual details until the date is confirmed."),
        f"assets/m{i}.jpg")
for index, folder in [("scenes", "observations"), ("sentinel", "sentinel")]:
    for r in read(index):
        credit = "USGS Landsat" if index == "scenes" else "Modified Copernicus Sentinel data"
        west, south, east, north = map(float, r["url"].split("/bbox/")[1].split("/")[0].split(","))
        add(f"{folder}-{r['year']}", r["sensor"].replace("landsat-", "Landsat ") + " · Sydney Harbour", "Satellite",
            r["date"], credit + " · Planetary Computer", r["source"],
            "Use for large changes only. Clouds and sensor gaps can obscure detail. " + r["id"],
            f"assets/{folder}/{r['year']}.png", also=[f"assets/{folder}/{r['year']}.json"],
            bounds=[[south, west], [north, east]])

# Curator checks against the scans themselves. One source can have multiple files.
def reviewed():
    records = {r["id"]: r for r in json.loads((DATA / "acquisitions.json").read_text("utf8"))}
    for uid, r in records.items():
        if uid.startswith("ns-1259-"):
            # The catalogue title says Sydney, but both scans show an unrelated land grant.
            assert r["status"] == "excluded" and not r["date"]
            continue
        if uid in ("bi-77-620-754", "ns-5108-2", "ns-1616-1", "ns-958-2",
                   "ns-5093-2", "ns-5097-2", "ns-5099-2", "ns-5101-2",
                   "ns-5143-2", "ns-5144-2", "ns-5145-2", "ns-5145-3", "ns-5146-2") or uid.startswith("ns-2003-"):
            continue
        note, title, date, kind, credit = (r[k] for k in ["note", "title", "date", "kind", "credit"])
        basis, also = "", []
        links = [v["url"] for v in r.get("alternates", [])]
        if uid == "ns-958-1" and "ns-958-2" in records:
            also = ["ns-958-2"]
        curated = {
            "ns-686-1": dict(date="1849–1902", basis="Chart corrections",
                note="Admiralty Chart No. 2042 (surveyed 1849, outer harbour 1896, large corrections to July 1902). Includes 1890 French survey inset of Sydney plus iron and coke works labels along the South Arm."),
            "ns-1213-1": dict(note="Hand-drawn survey at 100 ft to 1 in showing Mining Company’s coal wharf and adjacent harbour water lots (Lowden, McLean, Fraser, Mortimer). Undated pre-1900 waterfront context."),
            "ns-1214-1": dict(note="Blueprint town-lot plan of downtown Sydney (Esplanade, Charlotte, Great George, Dorchester through Townsend, Louisa Gardens, Oyster Cove, Maloney Creek and street widths). Undated."),
            "ns-1345-1": dict(date="1914-01-17", basis="Certified copy date",
                note="Certified Crown Land plan of the Southwest Arm of Sydney River and Matthews Creek (40 chains to 1 inch), dated 17 January 1914."),
            "ns-1619-1": dict(note="Hand-drawn tracing of Sydney Commons (East and West Common), Kilkenny Lake, S.W. Brook and the 1,375-acre General Mining Association tract. Undated regional grant context."),
            "ns-1621-1": dict(note="Blueprint of Part of Rockaway along Sydney River (100 ft to 1 in), showing East Bay Road, Intercolonial Railway, Asylum, farm structures and river soundings. Undated."),
            "ns-5093-1": dict(also=["ns-5093-2"], date="1890s", basis="Reverse inscription", title="Wentworth Creek Bridge, Kings Road",
                note="Reverse inscribed ‘1890’s’. Shows the wooden truss bridge on Kings Road over Wentworth Creek with the Old Reserve coal pier and town skyline behind."),
            "ns-5097-1": dict(also=["ns-5097-2"], date="1901", basis="Mount inscription", title="Charlotte Street fire · I",
                note="Inscribed ‘Fire 1901’ on print and reverse. Shows burned-out commercial blocks and utility poles along Charlotte Street."),
            "ns-5099-1": dict(also=["ns-5099-2"], date="1901", basis="Mount inscription", title="Charlotte Street fire from Prince Street",
                note="Inscribed ‘Big Sydney Fire 1901 · Charlotte St from Prince’, marking Smart Shop and Buckley’s corner along Charlotte Street."),
            "ns-5101-1": dict(also=["ns-5101-2"], date="1901", basis="Mount inscription", title="Charlotte Street fire · Prowse Bros and Crowell’s corner",
                note="Reverse inscribed ‘Sydney Fire 1901 · Charlotte St’. Shows brick ruins at Prowse Bros & Crowell’s corner."),
            "ns-5106-1": dict(title="St Patrick’s Church and waterfront",
                note="Mount labels St. Patrick’s Church (with round steeple) above waterfront wharves and timber houses. Exposure date unverified."),
            "ns-5109-1": dict(date="1953", basis="Mount inscription", credit="Nova Scotia Archives · photocollection 5109 · E. G. L. Wetmore",
                note="Mount dated 1953, photographed by E. G. L. Wetmore. Confirms the five-storey brick City of Sydney Hospital in Ashby."),
            "ns-5110-1": dict(date="1953", basis="Mount inscription", credit="Nova Scotia Archives · photocollection 5110 · E. G. L. Wetmore",
                note="Mount dated 1953, photographed by E. G. L. Wetmore. Confirms St. Rita’s Roman Catholic Hospital along Kings Road."),
            "ns-5137-1": dict(note="Kelly & Dodge photograph of the Bear Creek reservoir dam core-wall under construction, marking the material storehouse and engineer’s office. Exposure date unverified."),
            "ns-5139-1": dict(kind="Postcard", date="1920-07-31", basis="Printed caption",
                note="Real-photo postcard printed ‘July 31st 1920’ showing the Governor General’s inspection in Sydney."),
            "ns-5143-1": dict(also=["ns-5143-2"], kind="Postcard", date="1900s", basis="Reverse inscription", title="Charlotte Street · streetcar tracks",
                note="Reverse inscribed ‘Early 1900’s’. Shows electric tram tracks, overhead wires, horse carriage and brick commercial blocks on Charlotte Street."),
            "ns-5144-1": dict(also=["ns-5144-2"], date="1890s", basis="Reverse inscription", title="Charlotte Street · unpaved roadway",
                note="Reverse inscribed ‘1890’s’. Looks along unpaved Charlotte Street from a wooden bridge past mansard-roofed shops toward the Court House."),
            "ns-5145-1": dict(also=["ns-5145-2", "ns-5145-3"], kind="Postcard", date="1906-02-25", basis="Postmark date", title="Dorchester Street · Post Office and streetcar",
                note="Albert M. MacLeod postcard postmarked 25 February 1906. Shows the Post Office & Customs House, Royal Bank corner, electric streetcar and Sydney Hotel overlooking the harbour."),
            "ns-5146-1": dict(also=["ns-5146-2"], title="North Esplanade and harbour",
                note="Woodill photograph showing frame houses along North Esplanade overlooking Sydney Harbour and shipping piers. Exposure date unverified."),
            "ns-5147-1": dict(date="c. 1890", basis="Mount inscription", title="Sydney and Louisburg coaling pier",
                note="Mount inscribed ‘c. 1890’. Shows the timber coal-loading pier and vessels in Sydney Harbour."),
            "ns-5148-1": dict(date="1900-09-29", basis="Publication date", title="Whitney Pier coal trestle",
                note="Mount inscribed ‘Whitney Pier 1900 · Sept 29, 1900 Halifax Chronicle’. Shows the timber coal-loading trestle with S. & L. Ry hoppers and loading gantry."),
            "nsis-13556": dict(kind="Aerial", title="Downtown Sydney and Esplanade · aerial",
                note="Oblique aerial looking north along the Esplanade, Isle Royale Hotel, Charlotte Street, Muggah Creek rail yards and the DOSCO Open Hearth stacks. Exposure date unverified (late 1950s–early 1960s visual detail)."),
            "nsis-13600": dict(kind="Aerial", title="Sydney waterfront, downtown and steelworks · aerial",
                note="Oblique aerial covering harbour wharves, Esplanade, Isle Royale Hotel, churches, Muggah Creek and the DOSCO blast-furnace and open-hearth skyline. Exposure date unverified (late 1950s–early 1960s visual detail)."),
            "nsis-19719": dict(kind="Aerial", title="Muggah Creek, CNR roundhouse, steelworks and Whitney Pier · aerial",
                note="High-angle aerial looking north across North End houses, CNR roundhouse and yards, Muggah Creek, storage tanks, blast furnaces, five open-hearth stacks, piers and Whitney Pier. Exposure date unverified (CN logo on cars indicates 1960 or later)."),
            "nsis-16072": dict(note="Exterior view of the three-storey brick Sydney Provincial Building. Exposure date unverified (mid-century / early 1960s)."),
            "nsis-17167": dict(note="View of the Cape Breton County Court House across Wentworth Park pond. Exposure date unverified (mid-century / early 1960s)."),
            "wm-protector": dict(date="1943", basis="Dated",
                note="Winter 1943 view from HMCS Protector (Point Edward) looking east across Sydney Harbour to the DOSCO steel plant skyline."),
            "wm-harbour1910": dict(date="1910", basis="Dated",
                note="High-resolution 1910 panorama looking along a residential street toward Sydney Harbour wharves and steamships."),
            "wm-coalpier": dict(date="c. 1903", basis="Approximate",
                note="C. W. Vernon view (c. 1903) of the coal-loading pier in Sydney Harbour."),
            "wm-cokeovens": dict(date="c. 1900", basis="Approximate",
                note="C. W. Vernon general view (c. 1900) of the Sydney coke ovens during early plant operations."),
            "wm-kinsaak": dict(date="1903", basis="Publication year", credit="Nation Publishing · Wikimedia Commons",
                note="1903 view of the town of Sydney from the Tower of Kinsaak (Nation Publishing)."),
        }
        if uid in curated:
            c = curated[uid]
            title = c.get("title", title)
            date = c.get("date", date)
            kind = c.get("kind", kind)
            credit = c.get("credit", credit)
            basis = c.get("basis", basis)
            note = c.get("note", note)
            also = c.get("also", also)
        if uid == "bi-77-620-754-scan":
            also = ["bi-77-620-754"]
            date, basis = "c. 1901–1903", "Conflicting dates"
            note = "The Beaton album says circa 1901. The Community Albums record says circa 1903 for the same accession."
        if uid == "ns-5108-1":
            also = ["ns-5108-2"]
            date, basis, title = "c. 1890", "Reverse inscription", "Sydney from Hardwood Hill"
            note = "The reverse reads approximately 1890. Use for pre-plant context only."
        if uid in ("ns-5092-1", "ns-5105-1", "ns-5142-1", "nsis-11419"):
            date = {"ns-5092-1": "1956", "ns-5105-1": "1949", "ns-5142-1": "1949", "nsis-11419": "1961"}[uid]
            basis = "Mount inscription"
            note = "Year handwritten on the photograph mount. Capture date has not been independently confirmed."
            if uid == "nsis-11419":
                also = ["ns-1616-1"]
                note = "The related mounted print is marked 1961. The exposure date remains unverified."
        if uid in ("ns-5092-1", "ns-5091-1"):
            kind = "Aerial"
            if uid == "ns-5092-1":
                title = "Waterfront, downtown and the steelworks"
                credit += " · Bureau of Information 9525"
        if uid.startswith("ns-1996-"):
            also = ["ns-2003-1", "ns-2003-3"] if uid.endswith("1") else ["ns-2003-2", "ns-2003-4"]
            title = "Cape Breton road map and town insets" if uid.endswith("1") else "Sydney and Glace Bay street plans"
            note = "Related scans of the same side are grouped here. Check the printed town and revision before tracing."
        if uid == "ns-1289-1":
            note = "Blueprint showing Victoria Road, St Alban’s Avenue, Columbus Avenue and James Street."
        if uid == "wm-disco":
            basis, credit = "Publication year", "Nation Publishing · Wikimedia Commons"
        if uid == "wm-mccord":
            basis, note = "Caption date", "The museum title identifies 1901. The digital file carries a later date."
        if uid == "wm-pond":
            note = "David Smith’s caption identifies Sydney. The published geotag is disputed and excluded from the map."
        if uid == "build-2024":
            basis = "Survey program"
        if uid == "bi-89-517-18712":
            note = "Historic Nova Scotia identifies 1923. The Beaton album dates the same photograph circa 1923."
        if uid == "bi-77-49-183a":
            kind = "Postcard"
        if uid.startswith("bi-") and title in ("The Blast Furnaces", "Early Operations at the Steel Plant", "Dominion Coal Company Piers"):
            title += " · " + uid.split("-")[-1]
        if uid.startswith("nsis-"):
            title = title.replace(", Sydney Steel Plant", "").replace(", Sydney Steel", "") + " · " + uid[-5:]
        if uid.startswith("museum-visit-"):
            basis = "Decade only"
            links.append("https://sydneysteelmuseum.ca/")
        related = [records[i]["file"] for i in also]
        if uid in museum_copies:
            number = museum_copies[uid]
            related.append(f"assets/m{number}.jpg")
            links.append(url(f"M{number:02}"))
            note += f" Sydney Steel Museum image {number} shows the same view."
            if number == 15:
                title = "International piers and docks"
            if number == 25:
                title = "Open hearth · first tap of No. 6 furnace"
        add(uid, title, kind, date, credit, r["url"], note, r["file"], basis=basis,
            rights=r["rights"], also=related,
            links=links + [records[i]["url"] for i in also])
        assert rows[-1]["sha256"] == r["sha256"], uid


reviewed()
# Primary data, dated subsets, and reference-only indexes.
add("canvec-guide", "CanVec feature catalogue", "PDF", "", "Natural Resources Canada",
    CANVEC + "doc/CanVec_en_feature_catalogue.pdf#page=13", "Page 13 defines the source date used for the road observations.",
    "assets/census/CanVec_en_feature_catalogue.pdf")
for year, count in sorted(Counter(f["properties"]["validYear"] for f in read("censusRoads")["features"]).items()):
    add(f"roads-{year}", "Road observations · " + str(year), "Data", str(year), "Natural Resources Canada · CanVec 011K01",
        CANVEC + "50k_shp/011/k/canvec_011k01_shp.zip", f"{count:,} segments with this source year. Partial network only. The raw package spans 2005–2013.",
        "assets/census/canvec_011k01_shp.zip", basis="Source year", scene=f"roads-{year}", also=["data/censusRoads.js"])
add("provincial", "Provincial streets and buildings", "Data", "", "Service Nova Scotia", url("D04"),
    "The provincial layers have mixed capture dates. Use as a separate geographic reference.",
    "data/city.zip", scene="provincial", basis="Mixed dates", also=["data/modern.zip", "data/modern.js", "data/Sydney-GIS.zip", "data/base.js"],
    links=[url(f"D{i:02}") for i in range(1, 9) if i != 4] + ["https://data.novascotia.ca/d/h8jb-hzrm"],
    rights="Contains information licensed under the Open Government Licence – Nova Scotia.")
add("detected", "Machine-detected roofs", "Data", "", "Microsoft · Canadian Building Footprints", leads[8][3],
    "File published in 2019. Image dates are unknown. Footprints can contain detection errors.", "data/microsoft.geojson",
    basis="Mixed dates", scene="detected", also=["data/detected.js", "data/detected.zip"], rights="ODbL · Microsoft Canadian Building Footprints")
for n in (1, 2, 3):
    tiles = json.loads((DATA / f"ix{n}").read_text("utf8"))["features"]
    years = {t["attributes"]["VC_PHOYEAR"] for t in tiles}
    sheets = ", ".join(t["attributes"]["VC_DISTNAM"] for t in tiles)
    title = {1: "Colour air photo index", 2: "Monochrome air photo index", 3: "Historical air photo index"}[n]
    add(f"tiles-{n}", title, "Data", next(iter(years)) if len(years) == 1 else "",
        "Nova Scotia Geomatics Centre", GEO + f"BASE_NSODB_Indexes_UT83/MapServer/{n}",
        "The photographs are missing. The province lists these sheets for Sydney. " + sheets,
        f"data/ix{n}", basis="Index year", links=["https://nsgi.novascotia.ca/datalocator/indexing"])
for key in ("S07", "S08", "S17", "S18", "S21", "S23", "S25", "S26", "S27", "S28", "S29", "S30", "S31", "S32", "S33"):
    r = catalog[key]
    date = {"S17": "1949", "S18": "1951", "S21": "2016", "S25": "1957–1968", "S26": "2001", "S27": "2013"}.get(key, "")
    add(key, r["Item"].replace(" • ", " · "), "Record", date, r["Type"] + " · source register",
        url(key), use(key), basis="Publication year" if key == "S21" else "Research lead")
for i, (title, date, note, link) in enumerate(leads):
    if i in (4, 5, 6, 7, 8):
        continue
    add("lead-" + str(i), title, "Record", {"1957 / 1969": "1957–1969", "1907–08": "1907–1908",
        "From 1901": ""}.get(date, date), "Research lead", link, note, basis="Research lead")
for date, start, title in [("1968–1969", 16, "Plant photographs"), ("1969", 31, "March photographs"),
                           ("1969–1971", 46, "March, September and April photographs"), ("1971–1973", 61, "Rail mill and works")]:
    add("nsis-list-" + str(start), title, "Record", date, "Nova Scotia Information Service",
        NSA + f"information-service/results/?Search=Sydney+Steel&Start={start}",
        "Catalogue descriptions. Request scans by reference number.", basis="Finding aid")
for r in read("stories"):
    add("story-" + str(r["id"]), r["title"], "Record", {25: "1901", 112: "1923"}.get(r["id"], ""),
        "Historic Nova Scotia", "https://historicnovascotia.ca/items/show/" + str(r["id"]), r["address"],
        point=[r["longitude"], r["latitude"]], basis="Story subject")
for r in read("heritage"):
    add(r["unique_identifier_file_no"], r["property_name"], "Record", r.get("year_built", ""),
        "Nova Scotia heritage register", leads[4][3], r["civic_address"] + ". " + r.get("reason_for_registration", ""),
        point=[float(r["longitude"]), float(r["latitude"])], basis="Reported build year")
for r in read("commons"):
    dated = r["date"] if r["date"] and re.fullmatch(r"\d{4}(-\d\d-\d\d( \d\d:\d\d(:\d\d)?)?)?", r["date"]) else ""
    if r["date"].startswith("Taken on ") and r["year"]:
        dated = str(r["year"])
    add(f"commons-{r['id']}", r["name"].rsplit(".", 1)[0], "Photo", dated.split(" ")[0],
        (r["credit"] or "Contributor") + " · Wikimedia Commons", r["url"],
        (r["note"] or "See the original caption.") + (" · " + r["date"] if not dated else ""),
        rights=(r["license"] + " " + r["licenseURL"]).strip() or TERMS,
        point=[r["lng"], r["lat"]], basis="Contributor date" if dated else "Unverified date")

# An unindexed asset must be reviewed, never silently dropped.
excluded = {"assets/archive/ns/ns-1259-1.jpg", "assets/archive/ns/ns-1259-2.jpg"}
represented = {p for r in rows for p in [r.get("file"), *r.get("also", [])] if p}
assets = {p.relative_to(ROOT).as_posix() for p in (ROOT / "assets").rglob("*") if p.is_file()}
assert assets - represented == excluded, assets - represented
assert len(set(r["id"] for r in rows)) == len(rows)
for path in represented:
    assert (ROOT / path).is_file(), path
    if path.endswith(".zip"):
        with zipfile.ZipFile(ROOT / path) as archive:
            assert archive.testzip() is None, path
for row in rows:
    assert row["url"].startswith("https://"), row["url"]
    assert not row.get("end") or row["start"] <= row["end"], row["id"]

(DATA / "library.js").write_text("window.atlasLibrary=" + json.dumps(rows, ensure_ascii=False,
                                  separators=(",", ":")) + ";\n", "utf8")
with (DATA / "library.csv").open("w", encoding="utf-8-sig", newline="") as fh:
    fields = ["id", "title", "kind", "date", "basis", "start", "end", "credit", "note", "file", "width", "height", "pages",
              "page", "url", "rights", "links", "also", "scene", "point", "bounds", "bytes", "sha256"]
    writer = csv.DictWriter(fh, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    for row in rows:
        writer.writerow({k: " | ".join(map(str, v)) if isinstance(v, list) else v for k, v in row.items()})
print(f"{len(rows)} records, {sum('file' in r for r in rows)} local, {len(assets)} files in assets, {len(excluded)} excluded scans")
print(Counter(r["kind"] for r in rows if r.get("file")))
