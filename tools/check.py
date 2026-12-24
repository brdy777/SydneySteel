"""Check the working tree or an isolated copy of exactly what Git will commit."""
import argparse
import csv
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import statistics
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
ALIGN = Path("data/alignment")


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def run(*cmd, cwd=ROOT, **opts):
    print("+", *cmd, flush=True)
    subprocess.run(cmd, cwd=cwd, check=True, **opts)


def read(path):
    return path.read_text(encoding="utf-8-sig")


def bundle(path, prefix):
    body = read(path)
    require(body.startswith(prefix), f"Unexpected header in {path}")
    return json.loads(body[len(prefix):].rstrip(";\n "))


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def unique(items, label):
    require(len(items) == len(set(items)), f"Duplicate {label}")


def check_docs(root):
    for file in ["AGENTS.md", "docs/PLAN.md", "docs/WORKFLOW.md", "docs/DECISIONS.md",
                 "docs/NEXT.md", "docs/ALIGNMENT.md", "README.md", "data/alignment/report.md",
                 "docs/JUNCTIONS.md", "data/alignment/v2/report.md", "docs/ASHBY.md"]:
        path = root / file
        body = read(path)
        require(body.strip(), f"Empty {file}")
        for href in re.findall(r"\]\(([^)]+)\)", body):
            link = href.split("#")[0]
            if not link or link.startswith(("https://", "http://")):
                continue
            target = (path.parent / link).resolve()
            require(target.is_relative_to(root) and target.exists(), f"{file} broken link {href}")
    handoff = read(root / "docs/NEXT.md")
    for heading in ["Next task", "Evidence", "Verification"]:
        require(handoff.count("## " + heading + "\n") == 1, f"Check handoff heading {heading}")
    run(sys.executable, "tools/write_guide.py", "--check", cwd=root)


def check_sources(root):
    data = root / "data"
    records = bundle(data / "library.js", "window.atlasLibrary=")
    inventory = json.loads(read(data / "acquisitions.json"))
    register = rows(data / "library.csv")
    unique([r["id"] for r in records], "library ID")
    unique([r["id"] for r in inventory], "acquisition ID")
    unique([r["file"] for r in inventory], "acquisition path")
    require(len(records) == len(register), "Library CSV length changed")
    for r, row in zip(records, register):
        for k, value in row.items():
            v = r.get(k)
            expected = " | ".join(map(str, v)) if isinstance(v, list) else str(v if v is not None else "")
            require(value == expected, f"Stale CSV {r['id']} {k}")
        start, end = r["start"], r["end"]
        require((start is end is None) or (type(start) is int and type(end) is int and start <= end),
                f"Invalid year range {r['id']}")
        if "point" in r:
            lon, lat = r["point"]
            require(abs(lat) <= 90 and abs(lon) <= 180, f"Invalid coordinates {r['id']}")
        if "bounds" in r:
            (south, west), (north, east) = r["bounds"]
            require(-90 <= south < north <= 90 and -180 <= west < east <= 180, f"Invalid bounds {r['id']}")
    hashes = {}
    for r in records + inventory:
        require(r.get("rights") and r.get("credit") and r["url"].startswith("https://"),
                f"Missing credit, rights or URL {r['id']}")
        for name in r.get("also", []) + ([r["file"]] if r.get("file") else []):
            path = (root / name).resolve()
            require(path.is_relative_to(root) and path.is_file(), f"Missing or unsafe {name}")
        if not r.get("file"):
            continue
        path = root / r["file"]
        if path not in hashes:
            hashes[path] = hashlib.sha256(path.read_bytes()).hexdigest()
        require(hashes[path] == r["sha256"] and path.stat().st_size == r["bytes"], f"Changed original {path}")
    require({p.relative_to(root).as_posix() for p in (root / "assets/archive").rglob("*") if p.is_file()}
            == {r["file"] for r in inventory}, "Archive inventory and files differ")
    print(f"Verified {len(records)} records and {len(inventory)} acquisitions", flush=True)


def check_map(root):
    folder = root / ALIGN
    report = read(folder / "report.md")
    for path in [root / "assets/1265.jpg", root / "data/modern.js", folder / "points.csv", folder / "roads.json"]:
        content = path.read_bytes()
        if path.suffix != ".jpg":
            content = content.replace(b"\r\n", b"\n")
        require(hashlib.sha256(content).hexdigest() in report, f"Stale alignment input {path.name}")
    points = rows(folder / "points.csv")
    residuals = rows(folder / "residuals.csv")
    markers = bundle(folder / "map.js", "window.reviewMap=")["markers"]
    unique([(p["street"], p["cross"]) for p in points], "junction")
    unique([(float(p["x"]), float(p["y"])) for p in points], "source pixel")
    require(len(points) == len(residuals) == len(markers), "Mismatch in alignment tables")
    gaps = []
    for p, r, m in zip(points, residuals, markers):
        label = p["street"] + " × " + p["cross"]
        require(label == r["junction"] == m["name"] and p["district"] == r["district"] == m["area"]
                and p["role"] == r["role"] and p["role"] in ("fit", "check")
                and m["test"] == (p["role"] == "check"), f"Junction mismatch {label}")
        require(all(0 <= float(p[k]) == float(r[k]) < edge for k, edge in [("x", 2953), ("y", 2083)]),
                f"Invalid scan position {label}")
        gap = float(r["errorMetres"])
        measured = math.hypot(*(float(r["target"+axis])-float(r["mapped"+axis]) for axis in ("East","North")))
        require(abs(gap-measured) < .021 and abs(gap-m["gap"]) < .056, f"Inconsistent error {label}")
        if m["test"]:
            gaps.append(gap)
    require(len(gaps) == 15, "Preserve the 15 original checks or version the benchmark")
    rms = math.sqrt(statistics.mean(x*x for x in gaps))
    median = statistics.median(gaps)
    require(rms < 7 and median < 3.1 and max(gaps) < 18, "Street alignment regression")
    summary = f"| All | {len(points)-len(gaps)} | {len(gaps)} | {median:.2f} | {rms:.2f} | {max(gaps):.2f} |"
    require(summary in report, "Stale alignment summary")
    print(f"Verified {len(points)} junctions, reserved RMS {rms:.2f} m", flush=True)


def check_revision(root):
    folder = root / ALIGN / "v2"
    digest = hashlib.sha256(read(folder / "observations.csv").encode()).hexdigest()
    require(digest == "e4a986c321c5c947d35e592708485e6637a1adb8a91950d665eba0d39fab0961"
            and digest in read(folder / "report.md"), "Changed reserved observations")
    require(read(folder / "plan.wld") == read(folder.parent / "plan.wld"), "Different comparison grids")
    original = {r["junction"]:r for r in rows(folder.parent / "residuals.csv")}
    table = rows(folder / "comparison.csv")
    revision = bundle(folder / "markers.js", "window.revision=")
    markers = revision["markers"]
    for version, groups in revision["medians"].items():
        for group, value in groups.items():
            count = 15 if group == "original" else 8
            require(f"| {group} | {version.title()} | {count} | {value} |" in read(folder / "report.md"),
                    "Viewer median differs from report")
    unique([r["junction"] for r in table], "revised junction")
    require(len(markers) == len(table) == 63, "Missing revision points")
    gaps = []
    for m,r in zip(markers,table):
        name = r["junction"]
        old = original.get(name)
        role = r["role"]
        require(name == m["name"] and role in ("original","new","fit") and m["test"] == (role != "fit")
                and m["fresh"] == (role == "new"), f"Revision mismatch {name}")
        if old:
            require((old["role"] == "check") == (role == "original"), f"Original role changed {name}")
        if role == "original":
            require(old and all(old[k] == r[k] for k in ("x","y","targetEast","targetNorth"))
                    and old["errorMetres"] == r["firstMetres"], f"Changed benchmark {name}")
            gaps.append(m["gap"])
        for field, scan, value in [("localMetres","scan","gap"),("firstMetres","firstScan","firstGap")]:
            require(float(r[field]) == m[value] and abs(2*math.dist(m["pos"],m[scan])-m[value]) < .009,
                    f"Wrong comparison gap {name}")
    rms = math.sqrt(statistics.mean(g*g for g in gaps))
    require(len(gaps)==15 and sum(m["fresh"] for m in markers)==8 and rms < 6, "Revision regression")
    print(f"Verified 15 original and 8 tentative comparisons, revised original RMS {rms:.2f} m", flush=True)


def fast(root):
    check_docs(root)
    check_sources(root)
    check_map(root)
    check_revision(root)
    folder = root / ALIGN / "ashby"
    result = bundle(folder / "study.js", "window.ashby=")
    require(result["sha256"] == hashlib.sha256(read(folder / "readings.csv").encode()).hexdigest(),
            "Stale Ashby readings")
    require([s["id"] for s in result["sheets"]] == ["plan-1265","ns-1618-1","plan-1934","plan-1639"]
            and result["sheets"][1]["date"] == "Undated", "Review Ashby sources")
    require(abs(math.dist(result["near"]["utm"],result["hospital"])-result["near"]["gap"]) < .02,
            "Inconsistent Ashby candidate gap")
    require(abs(math.dist(result["culvert"]["utm"],result["far"]["utm"])-result["culvert"]["farGap"]) < .02
            and result["corridor"]["howeEnd"]["pct"] < result["corridor"]["rigbyEnd"]["pct"],
            "Inconsistent Ashby brook corridor")


def rebuild():
    # Recreate only the generator inputs in an isolated directory. No changes to the checkout.
    with tempfile.TemporaryDirectory(prefix="atlas-rebuild-") as temp:
        copy = Path(temp)
        outputs = ["data/library.js", "data/library.csv", "README.md"] + [
            str(ALIGN / n) for n in ["report.md", "map.js", "plan.webp", "plan.wld", "residuals.csv"]]
        outputs += [str(ALIGN / "v2" / n) for n in ["report.md","markers.js","plan.webp","plan.wld","comparison.csv"]]
        outputs.append(str(ALIGN / "ashby" / "study.js"))
        for name in ["assets", "data", "project", "tools"]:
            shutil.copytree(ROOT / name, copy / name, ignore=shutil.ignore_patterns("__pycache__"))
        for name in outputs:
            (copy / name).unlink(missing_ok=True)
        env = dict(os.environ, NODE_PATH=str(ROOT / "node_modules"))
        run("uv", "run", "tools/build_library.py", cwd=copy, env=env)
        run(sys.executable, "tools/write_guide.py", cwd=copy, env=env)
        run("uv", "run", "tools/align1900.py", cwd=copy, env=env)
        run("uv", "run", "tools/revise1900.py", cwd=copy, env=env)
        run("uv", "run", "tools/ashby.py", cwd=copy, env=env)
        for name in outputs:
            left, right = ROOT / name, copy / name
            equal = left.read_bytes() == right.read_bytes() if name.endswith(".webp") else read(left) == read(right)
            require(equal, f"Rebuild differs in {name}. Review inputs and renderer version.")
        print(f"All {len(outputs)} regenerated files match", flush=True)


def install():
    result = subprocess.run(["git", "config", "--get", "core.hooksPath"], capture_output=True, text=True)
    require(result.returncode in (0, 1) and result.stdout.strip() in ("", ".githooks"),
            "Existing Git hooks path found. Preserve it and integrate hooks manually.")
    if result.returncode == 1:
        hooks = Path(subprocess.check_output(["git", "rev-parse", "--git-path", "hooks"], text=True).strip())
        require(not any(p.is_file() and not p.name.endswith(".sample") for p in hooks.glob("*")),
                "Existing Git hooks found. Preserve them and integrate hooks manually.")
    run("git", "config", "--local", "core.hooksPath", ".githooks")


if __name__ == "__main__":
    os.chdir(ROOT)
    parser = argparse.ArgumentParser()
    flags = parser.add_mutually_exclusive_group()
    for option in ("full", "staged", "install-hooks", "rebuild"):
        flags.add_argument("--" + option, action="store_true")
    args = parser.parse_args()
    if args.install_hooks:
        install()
    elif args.staged:
        run("git", "diff", "--cached", "--check")
        with tempfile.TemporaryDirectory(prefix="atlas-index-") as temp:
            run("git", "checkout-index", "--all", "--prefix=" + Path(temp).as_posix() + "/")
            fast(Path(temp).resolve())
    else:
        fast(ROOT)
        if args.full or args.rebuild:
            rebuild()
        if args.full:
            run(sys.executable, "-B", "tests/workflow.py")
            for script in ["alignment", "atlas", "desktop", "three"]:
                run("node", f"tests/{script}.cjs")
