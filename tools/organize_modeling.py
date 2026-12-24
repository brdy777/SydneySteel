"""Organize modeling-ready Sydney Atlas images into modeling-sources/ with a full audit tracker.

Originals under assets/ remain untouched. Every image file under assets/ is
accounted for in modeling-sources/MANIFEST.csv and modeling-sources/TRACKER.md
as either selected (copied into an area subfolder), left_out, companion_or_duplicate,
or excluded_mismatch.
"""
from collections import Counter
import csv
import json
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
OUT = ROOT / "modeling-sources"
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}

AERIALS_AND_OVERVIEWS = {
    "wm-protector", "wm-harbour1910", "wm-kinsaak", "wm-mccord", "ns-5108-1",
    "bi-81-416-5496", "bi-77-66-200", "museum-13", "museum-34", "museum-41",
}

DOWNTOWN_AND_WATERFRONT = {
    "ns-5093-1", "ns-5097-1", "ns-5099-1", "ns-5101-1", "ns-5106-1",
    "ns-5143-1", "ns-5144-1", "ns-5145-1", "ns-5146-1",
    "nsis-14226", "nsis-16072", "nsis-17167",
    "bi-81-417-5497", "bi-77-919-1053", "museum-visit-01",
}

STEELWORKS_AND_MUGGAH_CREEK = {
    "bi-77-48-182", "bi-77-49-183a", "bi-77-56-190", "bi-77-6-135", "bi-77-620-754-scan",
    "bi-79-964-3944", "bi-79-966-3946", "bi-79-968-3948", "bi-79-969-3949",
    "bi-81-420-5500", "bi-81-421-5501", "bi-81-422-5502", "bi-81-423-5503", "bi-81-424-5504",
    "bi-84-512-14612", "bi-87-907-17437", "bi-87-92-16622", "bi-91-296-22257", "bi-91-298-22259",
    "bi-91-603-22564", "bi-91-604-22565", "bi-91-605-22566", "bi-91-609-22570", "bi-91-610-22571",
    "bi-93-90-24064", "bi-94-660-25175",
    "ns-5105-1", "ns-5107-1", "ns-5142-1", "ns-5147-1",
    "nsis-09489", "nsis-09490", "nsis-09500", "nsis-09706", "nsis-09707", "nsis-09709",
    "wm-coalpier", "wm-cokeovens", "wm-disco", "wm-rolling", "wm-pond", "wm-park",
    "museum-1", "museum-2", "museum-3", "museum-4", "museum-5", "museum-6", "museum-7",
    "museum-8", "museum-9", "museum-12", "museum-14", "museum-17", "museum-21", "museum-23",
    "museum-29", "museum-35", "museum-36", "museum-37", "museum-38", "museum-69", "museum-70",
    "museum-mill-02", "museum-mill-03", "museum-mill-04", "museum-mill-05",
}

WHITNEY_PIER_AND_COKEVILLE = {
    "ns-5148-1", "bi-87-513-17043", "bi-91-580-22550", "bi-91-593-22554",
}

ASHBY_SOUTH_END_AND_SURROUNDING = {
    "ns-5109-1", "ns-5110-1", "ns-5137-1",
}

LEFT_OUT_INTERIOR = {
    "museum-16", "museum-19", "museum-20", "museum-24", "museum-26", "museum-27", "museum-28",
    "museum-30", "museum-31", "museum-32", "museum-33", "museum-39", "museum-40",
    *{f"museum-{i}" for i in range(42, 68)}, "museum-71", "museum-72",
    "museum-mill-01", *{f"museum-mill-{i:02d}" for i in range(6, 23)},
    "nsis-09244", "nsis-09251", "nsis-11419", "nsis-11420", "nsis-11422",
    "nsis-11986", "nsis-11987", "bi-91-160-22121a",
}

LEFT_OUT_PEOPLE_AND_EVENTS = {
    "museum-11", "museum-18", "museum-22", "museum-68",
    *{f"museum-visit-{i:02d}" for i in range(2, 11)},
    "bi-77-594-728", "bi-77-69-203", "bi-77-920-1054", "bi-83-18-8318", "bi-83-6445-13745",
    "bi-84-514-14614", "bi-87-964-17494", "bi-89-409-18604", "bi-89-501-18696",
    "bi-89-504-18699", "bi-89-505-18700", "bi-89-510-18705", "bi-89-517-18712",
    "bi-90-460-19892a", "bi-91-602-22563", "bi-93-211-24185", "ns-5139-1",
}

FOLDER_DESCRIPTIONS = {
    "01-aerials-and-overviews": "Vertical/oblique aerials, panoramas, and elevated city/plant overviews (primary footprint + skyline references)",
    "02-maps-and-blueprints": "Historical town plans, blueprints, Admiralty chart, Goad/Almon excerpts, and topographic sheets",
    "03-downtown-and-waterfront": "Downtown streets, commercial blocks, public buildings, churches, bridges, and waterfront wharves",
    "04-steelworks-and-muggah-creek": "Exterior steelworks, blast furnaces, open hearth, coke ovens, mills, gates, slag, tar ponds, and shipping piers",
    "05-whitney-pier-and-cokeville": "Whitney Pier streets, coal trestle, Victoria Road plant edge, and neighbourhood postcards",
    "06-ashby-south-end-and-surrounding": "Ashby & South End landmarks (hospitals) and surrounding Bear Creek waterworks",
    "07-satellite-timelapse": "Landsat (1984–2026) and Sentinel-2 scenes for macro shoreline, clearing, and corridor changes",
}

COMPANION_REASONS = {
    "assets/archive/ns/ns-5093-2.jpg": "Reverse mount scan of ns-5093-1 (inscription: 1890's)",
    "assets/archive/ns/ns-5097-2.jpg": "Reverse mount scan of ns-5097-1 (inscription: Sydney Fire 1901)",
    "assets/archive/ns/ns-5099-2.jpg": "Reverse mount scan of ns-5099-1 (inscription: Sydney Fire 1901)",
    "assets/archive/ns/ns-5101-2.jpg": "Reverse mount scan of ns-5101-1 (inscription: Sydney Fire 1901)",
    "assets/archive/ns/ns-5108-2.jpg": "Reverse mount scan of ns-5108-1 (inscription: c. 1890)",
    "assets/archive/ns/ns-5143-2.jpg": "Reverse mount scan of ns-5143-1 (inscription: Early 1900's)",
    "assets/archive/ns/ns-5144-2.jpg": "Reverse mount scan of ns-5144-1 (inscription: 1890's)",
    "assets/archive/ns/ns-5145-2.jpg": "Postcard verso of ns-5145-1 (postmarked 25 Feb 1906)",
    "assets/archive/ns/ns-5145-3.jpg": "Archive transfer letter companion for ns-5145-1",
    "assets/archive/ns/ns-5146-2.jpg": "Reverse mount scan of ns-5146-1 (North Esplanade label)",
    "assets/archive/ns/ns-958-2.jpg": "Sheet 2 companion of 1877 A. F. Church map (ns-958-1)",
    "assets/archive/ns/ns-1616-1.jpg": "Mounted duplicate of nsis-11419 (interior open hearth tap)",
    "assets/archive/bi/bi-77-620-754.jpg": "Lower-res duplicate of selected bi-77-620-754-scan",
    "assets/archive/ns/ns-2003-1.jpg": "Related scan grouped under selected ns-1996-1",
    "assets/archive/ns/ns-2003-2.jpg": "Related scan grouped under selected ns-1996-2",
    "assets/archive/ns/ns-2003-3.jpg": "Related scan grouped under selected ns-1996-1",
    "assets/archive/ns/ns-2003-4.jpg": "Related scan grouped under selected ns-1996-2",
    "assets/m10.jpg": "Museum copy of selected ns-5142-1",
    "assets/m15.jpg": "Museum copy of selected nsis-09706",
    "assets/m25.jpg": "Museum copy of left-out nsis-11422 (interior furnace tap)",
    "assets/legend.png": "Derived legend crop from topo.zip (map key only)",
    "assets/overview.png": "Derived downscaled copy of selected assets/period.png",
    "assets/plan.png": "Derived warped helper render of selected assets/survey.png",
}

EXCLUDED_MISMATCH = {
    "assets/archive/ns/ns-1259-1.jpg": "Catalogue mismatch — scan shows Spry Harbour (1769), not Sydney",
    "assets/archive/ns/ns-1259-2.jpg": "Catalogue mismatch — scan shows Spry Harbour (1769), not Sydney",
}


def slugify(text, limit=42):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return (s[:limit].rstrip("-") or "image")


def decade_of(start, date_str):
    if isinstance(start, int):
        return f"{(start // 10) * 10}s"
    m = re.search(r"\b(1[789]\d{2}|20\d{2})\b", str(date_str or ""))
    if m:
        return f"{(int(m.group(1)) // 10) * 10}s"
    return "Undated"


def year_prefix(start, date_str):
    if isinstance(start, int):
        return str(start)
    m = re.search(r"\b(1[789]\d{2}|20\d{2})\b", str(date_str or ""))
    return m.group(1) if m else "undated"


def classify_record(r):
    uid, kind = r["id"], r["kind"]
    if kind == "Satellite":
        return ("selected", "07-satellite-timelapse", "Satellite scene for multi-year shoreline, clearing, and corridor tracking")
    if kind == "Map":
        return ("selected", "02-maps-and-blueprints", "Historical map/blueprint/chart for road, lot, and footprint geometry")
    if kind == "Aerial" or uid in AERIALS_AND_OVERVIEWS:
        return ("selected", "01-aerials-and-overviews", "Aerial or elevated panorama useful for footprints, skylines, and multi-angle context")
    if uid in DOWNTOWN_AND_WATERFRONT:
        return ("selected", "03-downtown-and-waterfront", "Exterior downtown/waterfront architecture, streets, and landmarks")
    if uid in STEELWORKS_AND_MUGGAH_CREEK:
        return ("selected", "04-steelworks-and-muggah-creek", "Exterior steelworks, furnaces, coke ovens, mills, piers, or Muggah Creek structures")
    if uid in WHITNEY_PIER_AND_COKEVILLE:
        return ("selected", "05-whitney-pier-and-cokeville", "Whitney Pier streets, coal trestle, or plant-edge building detail")
    if uid in ASHBY_SOUTH_END_AND_SURROUNDING:
        return ("selected", "06-ashby-south-end-and-surrounding", "Ashby, South End, or surrounding civic/infrastructure exterior")
    if uid in LEFT_OUT_INTERIOR:
        return ("left_out", "", "Interior mill equipment, furnace tapping, or industrial process close-up (no exterior map geometry)")
    if uid in LEFT_OUT_PEOPLE_AND_EVENTS:
        return ("left_out", "", "People, crew portrait, royal visit, ceremony, parade, or strike scene (limited architectural/map geometry)")
    raise ValueError(f"Unclassified library image record: {uid} ({kind}) {r['file']} — {r['title']}")


def load_existing_flags(manifest_path):
    flags = {}
    if manifest_path.is_file():
        with manifest_path.open("r", encoding="utf-8-sig", newline="") as fh:
            for row in csv.DictReader(fh):
                flags[row["original_file"]] = (row.get("enhanced", "no") or "no", row.get("modeled", "no") or "no")
    return flags


def main():
    lib_text = (ROOT / "data" / "library.js").read_text("utf8")
    library = json.loads(lib_text.split("=", 1)[1].strip(";\r\n "))
    by_file = {r["file"]: r for r in library if r.get("file")}

    all_asset_images = sorted(
        p.relative_to(ROOT).as_posix()
        for p in ASSETS.rglob("*")
        if p.is_file() and p.suffix.lower() in IMAGE_EXTS
    )

    manifest_path = OUT / "MANIFEST.csv"
    prev_flags = load_existing_flags(manifest_path)

    # Clean ONLY modeling-sources/ subfolders before repopulating so re-runs stay spotless.
    OUT.mkdir(parents=True, exist_ok=True)
    for folder in FOLDER_DESCRIPTIONS:
        target = OUT / folder
        if target.exists():
            shutil.rmtree(target)
        target.mkdir(parents=True, exist_ok=True)

    rows = []
    used_dests = set()

    for rel in all_asset_images:
        src = ROOT / rel
        enhanced, modeled = prev_flags.get(rel, ("no", "no"))
        if rel == "assets/r42-3.jpg":
            # Explicitly include restored 1942 RCAF aerial companion alongside r42-1.jpg.
            parent = by_file["assets/r42-1.jpg"]
            folder = "01-aerials-and-overviews"
            dest_name = "1942_rcaf-restored_victoria-park-and-the-steelworks.jpg"
            dest_rel = f"{folder}/{dest_name}"
            shutil.copy2(src, OUT / dest_rel)
            assert (OUT / dest_rel).stat().st_size == src.stat().st_size
            used_dests.add(dest_rel)
            rows.append(dict(
                status="selected", modeling_folder=folder, modeling_file=dest_rel,
                original_file=rel, id="rcaf-restored", kind="Aerial",
                date=parent["date"], decade="1940s",
                title="Victoria Park and the steelworks (restored copy of r42-1)",
                width=parent.get("width", ""), height=parent.get("height", ""),
                reason="Restored companion of 1942 RCAF aerial (useful side-by-side for tracing)",
                enhanced="yes", modeled=modeled,
            ))
            continue

        if rel in EXCLUDED_MISMATCH:
            rows.append(dict(
                status="excluded_mismatch", modeling_folder="", modeling_file="",
                original_file=rel, id=Path(rel).stem, kind="Map",
                date="", decade="Excluded", title="Spry Harbour (catalogue mismatch)",
                width="", height="", reason=EXCLUDED_MISMATCH[rel],
                enhanced="no", modeled="no",
            ))
            continue

        if rel in COMPANION_REASONS:
            rows.append(dict(
                status="companion_or_duplicate", modeling_folder="", modeling_file="",
                original_file=rel, id=Path(rel).stem, kind="Companion",
                date="", decade="Companion", title=Path(rel).name,
                width="", height="", reason=COMPANION_REASONS[rel],
                enhanced="no", modeled="no",
            ))
            continue

        if rel not in by_file:
            raise ValueError(f"Unaccounted image file under assets/: {rel}")

        r = by_file[rel]
        status, folder, reason = classify_record(r)
        date_str = r.get("date", "Undated")
        dec = decade_of(r.get("start"), date_str)
        dest_rel = ""
        if status == "selected":
            ext = src.suffix.lower()
            prefix = year_prefix(r.get("start"), date_str)
            slug = slugify(r["title"])
            dest_name = f"{prefix}_{r['id']}_{slug}{ext}"
            dest_rel = f"{folder}/{dest_name}"
            assert dest_rel not in used_dests, f"Duplicate target name: {dest_rel}"
            used_dests.add(dest_rel)
            shutil.copy2(src, OUT / dest_rel)
            assert (OUT / dest_rel).stat().st_size == src.stat().st_size
            if date_str == "Undated":
                reason += " (Undated — confirm period before dating geometry)"

        rows.append(dict(
            status=status, modeling_folder=folder, modeling_file=dest_rel,
            original_file=rel, id=r["id"], kind=r["kind"],
            date=date_str, decade=dec, title=r["title"],
            width=r.get("width", ""), height=r.get("height", ""),
            reason=reason, enhanced=enhanced, modeled=modeled,
        ))

    assert len(rows) == len(all_asset_images), "Row count mismatch against assets/ images"

    # Sort rows cleanly: selected by folder + filename, then left_out, companion, excluded
    order = {"selected": 0, "left_out": 1, "companion_or_duplicate": 2, "excluded_mismatch": 3}
    rows.sort(key=lambda x: (order[x["status"]], x["modeling_folder"], x["modeling_file"], x["original_file"]))

    fields = ["status", "modeling_folder", "modeling_file", "original_file", "id", "kind",
              "date", "decade", "title", "width", "height", "reason", "enhanced", "modeled"]
    with manifest_path.open("w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)

    # Write human-readable TRACKER.md
    counts = Counter(r["status"] for r in rows)
    folder_counts = Counter(r["modeling_folder"] for r in rows if r["status"] == "selected")
    lines = [
        "# Sydney Atlas · Modeling Image Workspace & Audit Tracker",
        "",
        "All originals remain untouched under `assets/`. Selected copies live in organized subfolders below with filenames prefixed by year (`<year-or-undated>_<id>_<slug>`) so they sort chronologically and map 1-to-1 back to `data/library.js`. Re-run `python tools/organize_modeling.py` after adding new archive images; existing `enhanced` and `modeled` flags in `MANIFEST.csv` are preserved.",
        "",
        "## Summary (100% of image files under `assets/` accounted for)",
        "",
        "| Status | Count | Meaning |",
        "| --- | ---: | --- |",
        f"| **Selected for modeling** | **{counts['selected']}** | Copied into organized `modeling-sources/` subfolders below |",
        f"| Left out (interior / people / events) | {counts['left_out']} | Kept only in `assets/` — listed below so you can pull any in |",
        f"| Companion / verso / duplicate | {counts['companion_or_duplicate']} | Back-of-card scans, duplicate copies, or helper crops |",
        f"| Excluded mismatch | {counts['excluded_mismatch']} | Confirmed non-Sydney scans (`ns-1259` Spry Harbour 1769) |",
        f"| **Total image files checked** | **{len(rows)}** | Every `.jpg`/`.png`/`.webp` under `assets/` |",
        "",
        "## Organized folders (`selected`)",
        "",
        "| Folder | Files | Purpose |",
        "| --- | ---: | --- |",
    ]
    for folder, desc in FOLDER_DESCRIPTIONS.items():
        lines.append(f"| `{folder}/` | {folder_counts[folder]} | {desc} |")

    lines.extend(["", "---", "", "## Selected images by folder", ""])
    for folder, desc in FOLDER_DESCRIPTIONS.items():
        group = [r for r in rows if r["modeling_folder"] == folder]
        lines.extend([
            f"### `{folder}/` ({len(group)} files)",
            f"_{desc}_",
            "",
            "| File | Date | Kind | Title | Original | Enhanced | Modeled |",
            "| --- | --- | --- | --- | --- | --- | --- |",
        ])
        for r in group:
            fname = Path(r["modeling_file"]).name
            title = r["title"].replace("|", "/")
            lines.append(f"| `{fname}` | {r['date']} | {r['kind']} | {title} | `{r['original_file']}` | {r['enhanced']} | {r['modeled']} |")
        lines.append("")

    lines.extend(["---", "", "## Left out / remaining images (not copied — review if you want any pulled in)", ""])
    for label, pred in [
        ("Interior / mill equipment / process close-ups", lambda r: r["status"] == "left_out" and r["id"] in LEFT_OUT_INTERIOR),
        ("People / crews / royal visits / strike scenes", lambda r: r["status"] == "left_out" and r["id"] in LEFT_OUT_PEOPLE_AND_EVENTS),
        ("Companions / versos / duplicates / derived helper crops", lambda r: r["status"] == "companion_or_duplicate"),
        ("Excluded mismatches (non-Sydney)", lambda r: r["status"] == "excluded_mismatch"),
    ]:
        group = [r for r in rows if pred(r)]
        lines.extend([
            f"### {label} ({len(group)} files)",
            "",
            "| Original | ID | Date | Title | Why left out |",
            "| --- | --- | --- | --- | --- |",
        ])
        for r in group:
            title = r["title"].replace("|", "/")
            reason = r["reason"].replace("|", "/")
            lines.append(f"| `{r['original_file']}` | `{r['id']}` | {r['date'] or '—'} | {title} | {reason} |")
        lines.append("")

    (OUT / "TRACKER.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"Accounted for {len(rows)} image files under assets/: "
          f"{counts['selected']} selected, {counts['left_out']} left_out, "
          f"{counts['companion_or_duplicate']} companion/duplicate, {counts['excluded_mismatch']} excluded.")
    for folder in FOLDER_DESCRIPTIONS:
        print(f"  {folder}: {folder_counts[folder]}")


if __name__ == "__main__":
    main()
