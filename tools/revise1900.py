# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "scipy==1.18.1", "pyproj==3.8.0"]
# ///
"""Compare the fixed second registration with the untouched first model."""
import csv
import hashlib
import json

import numpy as np
import align1900 as base

out = base.DATA / "v2"
observations = out / "observations.csv"
rows = list(csv.DictReader(observations.read_text().splitlines()))
records = [dict(p, role="fit" if fit else "original") for p, fit in zip(base.points, base.train)]
key = lambda p: (p["street"], p["cross"])
lookup = {key(p): i for i, p in enumerate(records)}
for row in rows:
    pair = key(row)
    if row["role"] == "remeasure":
        old = records[lookup[pair]]
        assert old["role"] == "fit"
        old.update(x=row["x"], y=row["y"])
        continue
    matches = [xy for xy, names in base.junctions.items() if set(pair) <= names]
    assert len(matches) == 1 and pair not in lookup, pair
    lookup[pair] = len(records)
    records.append(dict(row, role={"add":"fit", "check":"new"}[row["role"]],
                        target=base.utm.transform(*matches[0])))

X = np.array([(float(p["x"]), float(p["y"])) for p in records])
Y = np.array([p["target"] for p in records])
roles = np.array([p["role"] for p in records])
fit = roles == "fit"
before = base.warp(X)
after_model = base.model(X[fit], Y[fit], 300)
after = after_model(X)
distance = lambda a: np.linalg.norm(a, axis=-1)
old_gap, gap = distance(before-Y), distance(after-Y)
assert (sum(fit), sum(roles == "original"), sum(roles == "new")) == (40,15,8)

def omit(mask, x, indices, probe):
    keep = mask.copy()
    keep[indices] = False
    return distance(base.model(x[keep], Y[:len(x)][keep], 300)(x[[probe]]) - Y[probe])[0]

buller = lookup["Buller St", "Kitchener St"]
gunn = lookup["Gunn St", "Kitchener St"]
pitt = lookup["Bentinck St", "Pitt St"]
prince = Y[lookup["Bentinck St", "Prince St"]]
direction = prince - Y[lookup["Bentinck St", "Wentworth St"]]
charlotte = Y[lookup["Charlotte St", "Pitt St"]]
across = Y[lookup["George St", "Pitt St"]] - charlotte
t, _ = np.linalg.solve(np.column_stack([direction, -across]), charlotte-prince)
straight = prince + direction*t

# Fade only the difference between the fits. Keep the outer sheet fixed.
centres = X[[lookup[key(r)] for r in rows if r["role"] != "check"]]

def bounded(q):
    d = distance(q[:, None, :] - centres)
    u = np.clip((d - 100) / 150, 0, 1)
    weight = 1 - (u*u*(3-2*u)).prod(axis=1)
    first = base.warp(q)
    return first + weight[:, None] * (after_model(q) - first)

local = bounded(X)
local_gap = distance(local - Y)

if __name__ == "__main__":
    origin, w, h, project = base.render(bounded, out)
    baseline = json.loads((base.DATA / "map.js").read_text(encoding="utf8").split("=",1)[1].strip(";\n "))
    assert origin.tolist() == baseline["origin"] and (w,h) == (baseline["width"],baseline["height"])
    markers = []
    with (out/"comparison.csv").open("w", encoding="utf8", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow("district junction role x y targetEast targetNorth localEast localNorth firstMetres trialMetres localMetres".split())
        for i,p in enumerate(records):
            name = " × ".join(key(p))
            markers.append(dict(name=name, area=p["district"], test=not bool(fit[i]), fresh=roles[i].item()=="new",
                                pos=project(Y[i]).tolist(), scan=project(local[i]).tolist(),
                                firstScan=project(before[i]).tolist(), firstGap=round(float(old_gap[i]),2),
                                gap=round(float(local_gap[i]),2)))
            # A remeasured control uses the new pixel in every model comparison.
            writer.writerow([p["district"],name,roles[i],*X[i],*Y[i].round(2),*local[i].round(2),
                             round(old_gap[i],2),round(gap[i],2),round(local_gap[i],2)])

    medians = {version: {group: f"{np.median(errors[roles == group]):.2f}" for group in ("original","new")}
               for version,errors in [("first",old_gap),("local",local_gap)]}
    payload = dict(markers=markers, medians=medians)
    (out/"markers.js").write_text("window.revision="+json.dumps(payload,separators=(",",":"))+";\n",encoding="utf8")
    report = [
        "# Sydney 1900 · second registration",
        "", "Rebuild with `uv run tools/revise1900.py`. [Open comparison](../../../alignment.html) · [Observations and interpretation](../../../docs/JUNCTIONS.md) · [Every result](comparison.csv)",
        "", "Distances in metres. All three models use identical check pixels. First is the original registration. Trial is the predeclared global refit. Local limits the same adjustment to the neighbourhoods with new evidence. All points are compared with the frozen modern road network.",
        "", "| Checks | Model | Count | Median | RMS | Worst |", "|---|---|---:|---:|---:|---:|"]
    for group in ("original","new"):
        for model, errors in [("First",old_gap),("Trial",gap),("Local",local_gap)]:
            a = errors[roles == group]
            report.append(f"| {group} | {model} | {len(a)} | {np.median(a):.2f} | {np.sqrt(np.mean(a*a)):.2f} | {max(a):.2f} |")
    report += ["", "## Individual checks", "", "A positive change means the local fit increased the gap. New comparisons test tentative street identities as well as position. Keep them separate from the original benchmark.",
               "", "| Set | District | Junction | First | Trial | Local | Change |", "|---|---|---|---:|---:|---:|---:|"]
    for i in np.flatnonzero(~fit):
        report.append(f'| {roles[i]} | {records[i]["district"]} | {markers[i]["name"]} | {old_gap[i]:.2f} | {gap[i]:.2f} | {local_gap[i]:.2f} | {local_gap[i]-old_gap[i]:+.2f} |')

    probe = np.mgrid[0:2954:20,0:2084:20].reshape(2,-1).T
    initial = base.warp(probe)
    delta = bounded(probe)-initial
    outside = distance(probe[:,None,:]-centres).min(axis=1)>=250
    assert np.all(delta[outside] == 0)
    a = lookup["High St","Whitney Ave"]
    b = lookup["Hospital St","Whitney Ave"]
    c = lookup["Center St","Whitney Ave"]
    report += ["", "## Diagnostics", "",
        f"- Extending Wentworth–Prince to Pitt gives E {straight[0]:.2f}, N {straight[1]:.2f} in EPSG 26920. This is {distance(straight-Y[pitt]):.2f} m from the modern bend endpoint and {distance(straight-local[pitt]):.2f} m from the local scan placement. The extension assumes a straight street.",
        f"- At Buller and Kitchener, omitting Buller gives {omit(base.train,base.X,[buller],buller):.2f} m in the first fit and {omit(fit,X,[buller],buller):.2f} m in the trial. Omitting both Buller and Gunn gives {omit(fit,X,[buller,gunn],buller):.2f} m in the trial. The neighbourhood still depends on this pair.",
        f"- Along Whitney, straight-line High to Center distances are {distance(local[a]-local[c]):.1f} m on the local fit and {distance(Y[a]-Y[c]):.1f} m today. From High to the proposed Hospital crossing they are {distance(local[a]-local[b]):.1f} and {distance(Y[a]-Y[b]):.1f} m. Treat both Hospital pairs as unresolved.",
        f"- On a 20-pixel sample grid, maximum movement from the first registration is {distance(after_model(probe)-initial).max():.1f} m in the trial and {distance(delta).max():.1f} m locally. All {sum(outside)} samples beyond the adjustment neighbourhoods are unchanged.",
        "", "## Reproduction", "",
        "The comparison CSV applies all three models to the revised scan coordinates, including remeasured controls. The first viewer retains its original control readings. The [first report](../report.md) records the original inputs. SHA256 for the additional [observations](observations.csv) follows.",
        "", hashlib.sha256(observations.read_bytes().replace(b"\r\n",b"\n")).hexdigest()]
    (out/"report.md").write_text("\n".join(report)+"\n",encoding="utf8")
    print("\n".join(report[:14]))
