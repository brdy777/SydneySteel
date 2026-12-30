"""Check the working tree or an isolated copy of exactly what Git will commit."""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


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
                 "docs/NEXT.md", "docs/ARCHITECTURE.md", "docs/RESEARCH.md",
                 "research/README.md", "research/CONTINUE.md", "README.md"]:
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


def fast(root):
    check_docs(root)
    check_sources(root)
    for suite in ("geography", "places", "street-alignment"):
        run("node", f"tests/{suite}.cjs", cwd=root)


def rebuild():
    # Recreate only the generator inputs in an isolated directory. No changes to the checkout.
    with tempfile.TemporaryDirectory(prefix="atlas-rebuild-") as temp:
        copy = Path(temp)
        outputs = ["data/library.js", "data/library.csv", "README.md", "data/viewLabels.js", "data/roadReview.csv"]
        for name in ["assets", "data", "project", "tools"]:
            shutil.copytree(ROOT / name, copy / name, ignore=shutil.ignore_patterns("__pycache__"))
        for name in outputs:
            (copy / name).unlink(missing_ok=True)
        env = dict(os.environ, NODE_PATH=str(ROOT / "node_modules"))
        run("uv", "run", "tools/build_library.py", cwd=copy, env=env)
        run(sys.executable, "tools/write_guide.py", cwd=copy, env=env)
        run("uv", "run", "tools/geography_view.py", cwd=copy, env=env)
        for name in outputs:
            left, right = ROOT / name, copy / name
            equal = read(left) == read(right)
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
            run("node", "live-app/check.cjs")
