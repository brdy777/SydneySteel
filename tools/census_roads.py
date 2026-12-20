"""Build Sydney roads from the archived NRCan CanVec sheet, independently of modern roads.

Run python tools/census_roads.py with pyshp, pyproj, shapely, numpy and Pillow.
The bundled CanVec catalogue (p. 13) defines VALDATE as the date of source
evidence. This extract is neither a construction chronology nor a census file.
"""
from collections import Counter
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile
import json
import shapefile
from pyproj import Transformer
from shapely.geometry import Polygon, box, shape, mapping
from shapely import transform
from register import root, lonlat

BASE = "https://ftp.maps.canada.ca/pub/nrcan_rncan/vector/canvec/archive/canvec_archive_20130515/"
URL = BASE + "50k_shp/011/k/canvec_011k01_shp.zip"
CATALOGUE = BASE + "doc/CanVec_en_feature_catalogue.pdf#page=13"
CHECKSUM = "596de8525e98349f88b224eb57e1a10c078b1173e168904d96be9102234ba590"
ARCHIVE = root / "assets/census/canvec_011k01_shp.zip"
LAYER = "011k01_19_0_TR_1760009_1"
CITY = box(-60.231, 46.09, -60.135, 46.183)
SITE = Polygon([lonlat(*p) for p in [(55,50),(450,-40),(612,480),(830,640),(922,814),
                                      (834,916),(601,855),(401,714),(35,560)]])
# Audited against the 2006 image traces using proximity and common direction.
# Keep cross streets. Retain full linework if manual traces are switched off.
AIR_OVERLAPS = {
    9194: "Plant diagonal", 36417: "Plant diagonal", 18979: "South access",
    97077: "Yard approach", 27890: "Plant diagonal",
    57548: "Yard approach", 89025: "Plant diagonal", 7718: "Inside access",
    67266: "Plant diagonal", 24586: "Inside access", 40125: "Plant diagonal",
    74041: "Inside access", 73581: "Crossing road", 99009: "Crossing road",
    22667: "Crossing road", 34331: "Crossing road", 34727: "Crossing road",
    23532: "Crossing road", 34728: "Crossing road", 11751: "Crossing road",
    55319: "Crossing road", 12616: "Crossing road"
}


def format_date(value):
    return "-".join(p for p in (value[:4], value[4:6], value[6:8]) if p)


def collect():
    if sha256(ARCHIVE.read_bytes()).hexdigest() != CHECKSUM:
        raise ValueError("Unexpected edition of CanVec 011K01. Review source and dates.")
    with ZipFile(ARCHIVE) as archive:
        files = {ext: BytesIO(archive.read(LAYER + "." + ext)) for ext in ("shp", "shx", "dbf")}
        projection = archive.read(LAYER + ".prj").decode()
    wgs = Transformer.from_crs(projection, "EPSG:4326", always_xy=True)
    entries = []
    with shapefile.Reader(**files, encoding="latin1") as reader:
        for feature in reader.iterShapeRecords(bbox=CITY.buffer(.001).bounds):
            line = transform(shape(feature.shape.__geo_interface__), wgs.transform, interleaved=False).intersection(CITY)
            if line.is_empty or line.length == 0:
                continue
            assert line.is_valid and line.geom_type in {"LineString", "MultiLineString"}
            record = feature.record
            assert record.CODEPROV == "NS" and record.CODE == 1760011
            assert record.R_STNAME == record.L_STNAME
            assert record.CREDATE[:4] <= record.VALDATE[:4] and record.REVDATE == record.VALDATE
            date = format_date(record.VALDATE)
            name = record.R_STNAME if record.R_STNAME not in ("?", "-", "") else "Unnamed road"
            props = dict(group="Streets", src="RN", name=name, key="RN-" + record.ID,
                         site=line.intersects(SITE), validYear=int(date[:4]), validDate=date,
                         createdYear=int(record.CREDATE[:4]), createdDate=format_date(record.CREDATE),
                         source=URL, segment=record.ROADSEGID, roadClass=record.ROADCLASS,
                         note=f"CanVec 011K01 · source dated {date}. Construction date unknown.")
            if record.ROADSEGID in AIR_OVERLAPS:
                props["overlapsAir"] = AIR_OVERLAPS[record.ROADSEGID]
            geom = mapping(line)
            entries.append(dict(type="Feature", properties=props, geometry=geom))
    assert len(set(f["properties"]["key"] for f in entries)) == len(entries) > 2300
    assert {f["properties"]["segment"] for f in entries} >= AIR_OVERLAPS.keys()
    return entries


if __name__ == "__main__":
    roads = collect()
    result = dict(type="FeatureCollection", features=roads, bbox=CITY.bounds, source=URL,
                  sourceCredit="Adapted from Natural Resources Canada, CanVec 011K01, edition 12.0",
                  catalogue=CATALOGUE, sha256=CHECKSUM, layer=LAYER,
                  dateMeaning="Source date per road segment. Earlier versions and removed roads are absent.")
    out = root / "data/censusRoads.js"
    out.write_text("window.censusRoads=" + json.dumps(result, separators=(",",":"), ensure_ascii=False,
                                                       allow_nan=False) + ";", encoding="utf8")
    props = [f["properties"] for f in roads]
    print(len(roads), "roads", len(set(p["name"] for p in props) - {"Unnamed road"}), "named streets")
    print("By source year:", sorted(Counter(p["validYear"] for p in props).items()))
    print("Overlap candidates:", sorted(Counter(p["validYear"] for p in props if "overlapsAir" in p).items()))
