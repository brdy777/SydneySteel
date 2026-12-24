"""Collect publicly listed source files, keeping the best copy of each accession.

Run with uv run --with pillow --with requests --with beautifulsoup4 --with pymupdf
python tools/collect_sources.py. Never resizes or alters the scans.
"""
import hashlib
import io
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin

import pymupdf
import requests
from bs4 import BeautifulSoup
from PIL import Image
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT = Path(__file__).resolve().parents[1]
STORE = ROOT / "assets" / "archive"
INDEX = ROOT / "data" / "acquisitions.json"
NSA = "https://archives.novascotia.ca/"
BEATON = "https://www.flickr.com/photos/beatoninstitute/"
STRIKE = "https://historicnovascotia.ca/items/show/112"
COMMONS = "https://commons.wikimedia.org/w/api.php"
http = requests.Session()
http.headers["User-Agent"] = "SydneyAtlasLocalResearch/1.0 (historical mapping; local reference copies)"
http.mount("https://", HTTPAdapter(max_retries=Retry(total=2, backoff_factor=1,
                                                    status_forcelist=[429, 502, 503, 504])))


def fetch(url, **kwargs):
    r = http.get(url, timeout=45, **kwargs)
    r.raise_for_status()
    return r


def record(uid, title, kind, date, credit, url, download, note="", rights="Check archive terms before publication."):
    return dict(id=uid, title=title, kind=kind, date=date, credit=credit, url=url,
                download=download, note=note, rights=rights)


def save_index(stored):
    # Preserve the file and provenance of a mismatched scan, including on
    # incremental runs that use a previously saved download.
    for uid, item in stored.items():
        if uid.startswith("ns-1259-"):
            item.update(status="excluded", date="", title="Spry Harbour · sheet " + uid.split("-")[-1],
                        note="The catalogue describes proposed Sydney furnace lands in 1899. "
                        "The linked scans show Spry Harbour and 1769. Excluded from Sydney Atlas.")
    INDEX.write_text(json.dumps(sorted(stored.values(), key=lambda r: r["id"]),
                               ensure_ascii=False, indent=2) + "\n", "utf8")


def beaton():
    # The album without an anchor initially displays just 25 photographs.
    page = fetch(BEATON + "albums/72157629957505393/with/6993316194/").text
    album = json.JSONDecoder().raw_decode(page.split("modelExport: ")[1])[0]["main"]["set-models"][0]
    photos = album["data"]["photoPageList"]["data"]
    if len(photos["_data"]) != photos["totalItems"]:
        raise ValueError("Partial album response")
    overrides = {"9312581167": "1923", "9312581713": "c. 1925",
                 "9315366846": "1930", "9312582741": "c. 1945"}
    for item in photos["_data"]:
        d = item["data"]
        assert d["license"] == 3 and d["engagement"]["data"]["canDownload"]
        caption = BeautifulSoup(d["description"], "html.parser").get_text()
        ref = re.search(r"Reference Number:\s*([\w-]+)", caption, re.I)[1]
        date = overrides.get(d["id"]) or re.search(r"Date of Creation:\s*([^\n]+)", caption)[1].strip()
        date = date.replace("ca. ", "c. ").replace("c. 192-", "1920s").replace("c. 197-", "1970s")
        largest = max((v["data"] for v in d["sizes"]["data"].values()),
                      key=lambda s: s["width"] * s["height"])
        artist = re.search(r"(?:Photographer|Collection):\s*([^\n]+)", caption)
        artist = artist[1].strip() if artist else ""
        if d["id"] == "9312582741":
            artist = "Nova Scotia Bureau of Information"
        credit = "Beaton Institute, Cape Breton University · " + ref
        if artist and "Unknown" not in artist:
            credit += " · " + artist
        kind = "Photo"
        if ref in ("87-513-17043", "77-49-183a"):
            kind = "Postcard"
        yield record("bi-" + ref, d["title"].strip('". '), kind, date, credit,
                     BEATON + d["id"] + "/", "https:" + largest["url"],
                     "Sydney Steel collection. Dates follow the archive caption.",
                     "CC BY-NC-ND 2.0 · https://creativecommons.org/licenses/by-nc-nd/2.0/")


def historic():
    media = BeautifulSoup(fetch(STRIKE).content, "html.parser").select("a.file[href*='fullsize/']")
    refs = ["77-49-183a", "91-580-22550", "89-517-18712", "89-501-18696",
            "77-594-728", "89-505-18700", "89-510-18705"]
    assert len(media) == len(refs) and "Blast Furnace" in media[0]["title"]
    for i, (el, ref) in enumerate(zip(media, refs)):
        yield record("bi-" + ref, el["title"], "Photo" if i else "Postcard",
                     ["c. 1920", "c. 1912"][i] if i < 2 else "1923",
                     "Beaton Institute via Historic Nova Scotia · " + ref.rstrip("a"), STRIKE,
                     el["href"].replace("/fullsize/", "/original/"), "Sydney steel strike collection.")


def archives(only=None):
    entries = [
        (958, "1877", "Sydney Town · A. F. Church inset", "Pre-plant streets, Washing Brook, Capt. J. Lorway and Colby (Mr. Rigby) along Cottage Road."),
        (686, "1849–1902", "Sydney Harbour · Bayfield chart No. 2042", "Surveyed 1849 with corrections to 1902. Reference for harbour shoreline, wharves and depths."),
        (1213, "", "Sydney water lots", "Historical water-lot survey along Sydney Harbour. Check sheet annotations for date."),
        (1214, "", "Plan of Sydney · F/240", "Early municipal plan of Sydney. Check sheet annotations and street extents."),
        (1259, "", "Spry Harbour · catalogue mismatch", "Record 1259 describes Sydney furnace lands. The displayed scans refer to Spry Harbour and 1769. Excluded."),
        (1266, "1900", "Sydney · Burns property subdivision", "Cornishtown, Cabot, Spruce and Vulcan near Grand Lake Road. Does not show the Hospital Street block in Ashby."),
        (1289, "1904", "Whitney Pier area", "Check street and lot alignments against the sheet."),
        (1345, "1914", "Sydney River · Southwest Arm land grants", "17 January 1914. Reference for Sydney River and southern road approaches."),
        (1618, "", "Sydney street blueprint · Ashby and Whitney Pier", "Undated. A handwritten tag suggests 1905 with a question mark. Two crossings on Whitney Avenue between High and Center have different extents. Neither is labelled Hospital Street."),
        (1619, "", "Plan of Sydney · V7 240", "Undated Sydney city plan in the V7 240 series. Inspect for road extensions and period landmarks."),
        (1621, "", "Sydney · part of Rockaway", "Undated subdivision plan in the V7 240 series. Inspect for South End and Rockdale street alignments."),
        (1362, "1916", "Dorchester and Charlotte block", "3 April 1916. Local detail only."),
        (1966, "1978", "Sydney street map · reverse", "Companion sheet to the street plan. Check the dates printed on the map."),
        (1979, "1979", "Industrial Cape Breton", "Regional context and transport links."),
        (1996, "1980", "Sydney and area street maps", "Regional multi-town sheet. Check the printed town name."),
        (2003, "1980", "Cape Breton street atlas", "Regional multi-town sheet. Check the printed town name."),
        (181, "1903", "Coal railways and shipping piers", "Bird’s-eye illustration by Nation Publishing. Diagrammatic."),
        (749, "1967", "March of Concern", "Xavier College students protesting the proposed plant closure."),
    ]
    map_ids = {686, 958, 1213, 1214, 1259, 1266, 1289, 1345, 1362, 1618, 1619, 1621, 1966, 1979, 1996, 2003}
    for idx, title in [(1616, "Steel industry in Sydney"), (5091, "Sydney from the air · I"),
                       (5092, "Sydney from the air · II"), (5105, "Sydney and the steel mills"),
                       (5107, "Harbour vessels and piers"), (5108, "Sydney from Hardwood Hill"),
                       (5142, "Approach to the DOSCO mills"),
                       (5093, "Wentworth Creek Bridge"),
                       (5097, "Charlotte Street fire · I"),
                       (5099, "Charlotte Street fire from Prince Street"),
                       (5101, "Charlotte Street fire · Prowse Bros and Crowell’s corner"),
                       (5106, "St Patrick’s Church · sepia view"),
                       (5109, "City of Sydney Hospital"),
                       (5110, "St Rita’s Roman Catholic Hospital"),
                       (5137, "Bear Creek reservoir dam core-wall"),
                       (5139, "Visit of the Duke of Devonshire to Sydney"),
                       (5143, "Charlotte Street · I"),
                       (5144, "Charlotte Street · II"),
                       (5145, "Dorchester Street · litho postcard"),
                       (5146, "North Esplanade"),
                       (5147, "Sydney and Louisburg coaling pier"),
                       (5148, "Whitney Pier · Chronicle Herald")]:
        entries.append((idx, "", title, "The archive record supplies no exposure date."))
    for idx, date, title, note in entries:
        if only is not None and idx not in only:
            continue
        series = {181: "meninmines", 749: "communityalbums/CapeBreton"}.get(idx, "maps" if idx in map_ids else "photocollection")
        url = f"{NSA}{series}/archives/?ID={idx}"
        page = BeautifulSoup(fetch(url).content, "html.parser")
        pages = [urljoin(url, a["href"]) for a in page.select('a[href*="&Page="]')] or [url]
        for number, link in enumerate(dict.fromkeys(pages), 1):
            if idx == 1966 and number == 1:
                continue
            scan = page if number == 1 else BeautifulSoup(fetch(link).content, "html.parser")
            anchor = scan.select_one("a[href$='.jpg']")
            if anchor:
                image = urljoin(link, anchor["href"])
            else:
                img_el = scan.select_one("img[src*='/images/']")
                image = urljoin(link, img_el["src"])
            uid = "bi-83-18-8318" if idx == 749 else f"ns-{idx}-{number}"
            name = title + (f" · sheet {number}" if len(pages) > 1 else "")
            credit = "Beaton Institute · bi-83-18-8318" if idx == 749 else f"Nova Scotia Archives · {series} {idx}"
            yield record(uid, name, "Photo" if idx == 749 or series == "photocollection" else "Map", date, credit,
                         link, image, note)


def information_service():
    # Only the digitized entries have links. The remaining descriptions are research leads.
    url = NSA + "information-service/results/?Search=Sydney+Steel"
    page = BeautifulSoup(fetch(url).content, "html.parser")
    for title in page.select("a.archives .results-title"):
        link = urljoin(url, title.parent["href"].split("&")[0])
        image = title.find_parent(class_="row").select_one("img")["src"]
        ref = Path(image).stem
        text = title.get_text(strip=True)
        yield record("nsis-" + ref, text.removesuffix(", 1955"), "Photo",
                     "1955" if "1955" in text else "",
                     "Nova Scotia Information Service · " + ref, link, urljoin(url, image),
                     "Nova Scotia Archives. Individual works and equipment may have changed between exposures.")
    yield record("bi-map-183", "Industrial Cape Breton and Sydney Harbour", "Map", "1903",
                 "Beaton Institute · bi-map-183", NSA + "communityalbums/capebreton/archives/?ID=691",
                 NSA + "images/150CapeBreton/201732837.jpg", "Sydney inset, shipping routes and coal markets.")
    yield record("bi-77-620-754-scan", "Dominion works from Sydney Harbour", "Photo", "c. 1903",
                 "Beaton Institute · 77-620-754", NSA + "communityalbums/capebreton/archives/?ID=737",
                 NSA + "images/150CapeBreton/201732926.jpg", "Same accession dated circa 1901 on Flickr.")
    for idx, ref, title, kind, note in [
        (1445, "13556", "Sydney · The Esplanade", "Photo", "Nova Scotia Information Service mid-century streetscape along the Esplanade."),
        (1451, "13600", "City of Sydney", "Photo", "Nova Scotia Information Service general view of Sydney."),
        (1539, "14226", "Wentworth Park, Sydney", "Photo", "Nova Scotia Information Service evening view at Wentworth Park."),
        (1937, "16072", "Sydney Provincial Building", "Photo", "Nova Scotia Information Service view of the Sydney Provincial Building."),
        (2087, "17167", "Court House in Sydney", "Photo", "Nova Scotia Information Service view of the Sydney Court House."),
        (2440, "19719", "Sydney area · aerial", "Aerial", "Nova Scotia Information Service aerial view of Sydney."),
    ]:
        link = f"{NSA}information-service/archives/?ID={idx}"
        img = f"{NSA}images/information-service/{ref}.jpg"
        yield record("nsis-" + ref, title, kind, "", "Nova Scotia Information Service · " + ref, link, img, note)


def museum():
    for group, slug, count in [("mill", "the-steel-making-process", 22), ("visit", "the-queens-visit", 10)]:
        url = "https://sydneysteelmuseum.ca/gallery/" + slug + "/"
        gallery = BeautifulSoup(fetch(url).content, "html.parser")
        photos = gallery.select('a[href*="uploads/photo-gallery/"]')
        assert len(photos) == count
        for i, link in enumerate(photos, 1):
            title = link.get_text(strip=True).replace("Coke Over", "Coke oven") or "Royal visit"
            if group == "mill":
                label, date = "steelmaking", ""
                note = "Process reference only. The gallery gives no exposure date."
            else:
                label, date = "royal visits", "1950s"
                note = "The museum dates two plant visits to the 1950s. Individual photograph dates remain unverified."
            yield record(f"museum-{group}-{i:02}", title + f" · {i:02}", "Photo", date,
                         "Sydney Steel Museum · " + label, url, link["href"], note)


def documents():
    yield record("esaa-2012", "Stabilizing the Sydney tar ponds", "PDF", "2012",
                 "Gangopadhyay, Ingraham & Webster · RemTech", "https://esaa.org/wp-content/uploads/2021/04/12-Gangopadhyay.pdf#page=7",
                 "https://esaa.org/wp-content/uploads/2021/04/12-Gangopadhyay.pdf",
                 "Page 7 compares July 2008 with August 2012. Check each caption for the exposure date.")
    pdf = "https://buildns.ca/wp-content/uploads/2025/06/February-25-2025-Open-Hearth-Park-and-Harbourside-East-2024-Long-Term-Maintenance-and-Monitoring-Groundwater-Event-Final-Report.pdf"
    yield record("build-2024", "Open Hearth Park and Harbourside East", "PDF", "2024",
                 "Build Nova Scotia · groundwater monitoring", pdf, pdf,
                 "2024 monitoring program, reported in 2025. Check figure dates separately.")
    report = "https://novascotia.ca/nse/ea/tarponds/RMOB.2012.Report.pdf"
    yield record("ns-oversight-2012", "Tar ponds and coke ovens · oversight report", "PDF", "2012",
                 "Remediation Monitoring Oversight Board", report + "#page=2", report,
                 "Fourth annual report. Aerial views on PDF page 2. Report year only.")


def commons():
    items = {
        "SydneySteel(Rolling)MillCa1900.jpg": ("rolling", "Rolling mill", "c. 1900"),
        "Sydney, Cape Breton, NS, 1901 (2921300569).jpg": ("mccord", "Sydney, Cape Breton", "1901"),
        "FMIB 35367 Dominion Iron and Steel Company.jpeg": ("disco", "Dominion Iron and Steel Company", "1903"),
        "Sydney Tar Pond Nova Scotia.jpeg": ("pond", "Sydney tar pond", "2005"),
        "Open Hearth Park.jpg": ("park", "Open Hearth Park", "2017"),
        "HMCS Protector 1943.jpg": ("protector", "HMCS Protector, Sydney Harbour and steel plant", "1943"),
        "Sydney, Cape Breton and its harbour.jpg": ("harbour1910", "Sydney and its harbour", "1910"),
        "CoalPierCapeBretonCa1900.jpg": ("coalpier", "Coal loading pier, Sydney", "c. 1903"),
        "SydneyCokeOvenGeneralViewCa1900.jpg": ("cokeovens", "Sydney coke ovens general view", "c. 1900"),
        "FMIB 35398 Town of Sydney from the Tower of Kinsaak.jpeg": ("kinsaak", "Town of Sydney from the Tower of Kinsaak", "1903"),
    }
    params = dict(action="query", format="json", titles="|".join("File:" + name for name in items),
                  prop="imageinfo", iiprop="url|extmetadata|size")
    pages = fetch(COMMONS, params=params).json()["query"]["pages"]
    for page in pages.values():
        image = page["imageinfo"][0]
        def field(key):
            html = image["extmetadata"].get(key, {}).get("value", "")
            return " ".join(BeautifulSoup(html, "html.parser").stripped_strings) if "<" in html else html
        uid, title, date = items[page["title"][5:]]
        print(uid, field("DateTimeOriginal"), field("Artist")[:120], field("LicenseShortName"))
        yield record("wm-" + uid, title, "Photo", date, field("Artist")[:170] + " · Wikimedia Commons",
                     image["descriptionurl"], image["url"],
                     "Check the original record for publication and capture dates.",
                     field("LicenseShortName") + " " + field("LicenseUrl"))


def collect(group):
    choices = []
    for r in group:
        try:
            raw = fetch(r["download"]).content
            if r["kind"] == "PDF":
                with pymupdf.open(stream=raw, filetype="pdf") as doc:
                    r["pages"] = len(doc)
                score = len(raw)
                suffix = ".pdf"
            else:
                with Image.open(io.BytesIO(raw)) as im:
                    im.load()
                    assert im.format == "JPEG"
                    r["width"], r["height"] = im.size
                    score = im.width * im.height
                suffix = ".jpg"
            choices.append((score, len(raw), r, raw))
        except Exception as err:
            print(r["id"], err, flush=True)
    if not choices:
        return None
    score, size, r, raw = max(choices, key=lambda c: c[:2])
    dest = STORE / r["id"].split("-")[0] / (r["id"] + suffix)
    dest.parent.mkdir(exist_ok=True, parents=True)
    if dest.exists() and dest.read_bytes() != raw:
        raise ValueError(f"Review change to {dest.name} before replacement")
    if not dest.exists():
        dest.write_bytes(raw)
    r.update(file=dest.relative_to(ROOT).as_posix(), bytes=size, sha256=hashlib.sha256(raw).hexdigest())
    if len(group) > 1:
        r["alternates"] = [dict(url=a["url"], width=a.get("width"), height=a.get("height"))
                           for a in group if a != r]
    print(r["id"], score, size, flush=True)
    return r


if __name__ == "__main__":
    existing = json.loads(INDEX.read_text("utf8")) if INDEX.exists() else []
    stored = {r["id"]: r for r in existing if (ROOT / r["file"]).is_file()}
    all_series = dict(museum=museum, information_service=information_service, documents=documents,
                      commons=commons, beaton=beaton, historic=historic, archives=archives)
    chosen = [all_series[n] for n in sys.argv[1:]] if len(sys.argv) > 1 else list(all_series.values())
    groups = {}
    for series in chosen:
        for source in series():
            if source["id"] not in stored:
                groups.setdefault(source["id"], []).append(source)
    with ThreadPoolExecutor(4) as pool:
        for result in pool.map(collect, groups.values()):
            if not result:
                continue
            stored[result["id"]] = result
            save_index(stored)
    save_index(stored)
    print(len(stored), "accessions")
    if groups.keys() - stored.keys():
        raise SystemExit("Missing sources: " + ", ".join(groups.keys() - stored.keys()))
