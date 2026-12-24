# Sydney Atlas decisions

Record consequential choices with the date recorded, reason, consequences and links. Supersede a choice with a new entry so its history remains available. See [the plan](PLAN.md) and [current work](NEXT.md).

## 2026-12-24 · Map and timeline

The planned main experience is a continuous historical map with decade navigation and individual years. Keep Library, Selection and exports available for research. Remove All Dates, live imagery and source selection from the future primary map. The existing application still opens on the library. The [comparison](../alignment.html) is a separate research view during registration.

## 2026-12-24 · Evidence and registration

Use dated observations and persistent feature identities. Track location, existence and appearance separately. Use current streets as candidate reference geometry. Historical evidence is required before drawing them for a given year. Establish 2D placements before introducing detailed 3D assets. Preserve original files and record uncertain interpretations.

Keep the first 1900 registration at commit `fb8f390` as the benchmark. A new model or reinterpretation after inspecting reserved errors needs a fresh validation set. Include sparse areas and the effect of dropping controls in reviews. See [method](ALIGNMENT.md) and [report](../data/alignment/report.md).

## 2026-12-24 · Local integration and publication

The remote default branch was master. GitHub Pages served the root of 3d-steelplant. This makes a routine push to the latter a release. The local atlas/integration branch separates development from both. Commit `3ca1be9` preserves pre-existing work including research-only material. Review the entire outgoing history and distribution rights before any publication. A release may need a separately prepared public export since removing a file from the tip leaves older commits accessible.

## 2026-12-24 · Automation and review

Use reproducible checks for calculations, dates, hashes and generated outputs. Codex coordinates work and verifies evidence. Use Gemini through agy for bounded independent readings when useful. A reviewer is never a second historical source. Keep quota-consuming checks out of routine commits and CI.

## 2026-12-24 · Local 1900 correction

Use the [bounded adjustment](JUNCTIONS.md) for review. Keep both versions available offline and keep the modern bend at Pitt in the comparison. Report tentative correspondences separately. A smaller gap cannot establish a historical street identity. The existing Atlas layers remain independent.

## 2026-12-24 · Retired viewer

Removed the former reconstruction studio, its guide, exclusive scripts, tests and historical screenshots. Kept the current Atlas, research overlay, standalone 3D comparison and archival data. The 3D test now runs directly. Earlier interface files remain recoverable through Git at 6f3751a.

## 2026-12-24 · Ashby street identity

The [near branch](ASHBY.md) is the leading positional match at Whitney. Preserve the unnamed 1900 T junction separately from the farther through street. Do not assign a 1900 Hospital name, a construction date or a continuation to Howe. Keep record 1618 undated. Keep the prior failed matches and both registration models intact. The new reading was chosen after inspecting the discrepancy and stays outside the check sets.

## 2026-12-24 · Brooklands, Colby and the Wash Brook gap

Read the 1900 tracts across High–Center as `BROOKLANDS (B1)` and `COLBY (E1)` from the `LANDS FOR SALE` key; retire `"Colby Place"` because the adjacent `ST` belongs to `CENTER ST`, and keep modern `Colby St` off Cottage Road (near the 1877 Rigby estate in record `ns-958-1`) distinct. Treat the 1900 Colby through-line (57.1%) and the undated blueprint’s two-block `Rigby Road` elbow beside `Washing Brook` (61.0%) as separate features rather than one shifted street. Use McAlpine’s 1907–1908 street directory to bracket `Hospital Street`, `Brookland Hospital` and the unbroken `Rigby Road` name before `Howe Street` split across the hospital parcel and brook, without inferring legal discontinuance or exact opening dates without deed, council or insurance-plate records.
