# Sydney Atlas handoff

## Next task

**Check the Dodd and Dorchester discrepancy by the former station.** Start from local atlas/integration and compare [the original](../assets/1265.jpg), [the undated blueprint](../assets/archive/ns/ns-1618-1.jpg), [the 1934 illustration](../assets/beaton1934.jpg), [the later city plan](../assets/1639.jpg) and McAlpine’s 1907–1908 street directory (pp. 1290 and 1295 for Dodd, Dorchester, Intercolonial and Johnson). Identify the Mathew, Dorchester and Intercolonial approaches and review the station boundary. Test whether the 35.46 m gap follows a changed crossing, a name mismatch or a scan reading. Record evidence and uncertainty without changing the frozen comparisons.

For Ashby, the [updated study](ashby.html) and [notes](ASHBY.md) identify the 1900 `BROOKLANDS (B1)` and `COLBY (E1)` sale tracts (retiring `"Colby Place"`), place Wash Brook at ~49%–52% of the High–Center span beside the undated blueprint’s unsubdivided hospital block and 90° `Rigby Road` elbow, and confirm from the 1907–1908 street directory that `Hospital Street` and `Brookland Hospital` were already established with no second crossing between `Center` and `Hospital`. All 52 Sydney entries in the online Nova Scotia Archives map index were screened; determining whether the 1900 Colby cross-line remained purely on paper requires offline Registry of Deeds plans, council minutes or on-site Beaton Institute Goad plates. Preserve both failed matches and keep record 1618 undated. The plant and waterfront still need independent survey references.

## Evidence

- [Ashby, Brooklands & Colby findings](ASHBY.md) · [Readings](../data/alignment/ashby/readings.csv) · [Four-plan & brook comparison](ashby.html) · [Candidate on overlay](../alignment.html#ashby) · [1877 town inset](../assets/archive/ns/ns-958-1.jpg)
- [Plan](PLAN.md) · [Decisions](DECISIONS.md) · [Workflow](WORKFLOW.md) · [Method](ALIGNMENT.md) · [Second registration](../data/alignment/v2/report.md)
- Began at 8e2711d on `atlas/brookland-colby`. Added Nova Scotia Archives map 958 (1877 A. F. Church *Sydney Town* inset showing pre-subdivision `Washing Brook` and the `Colby` / Rigby estate on Cottage Road, local research copy subject to rights review) and cross-checked McAlpine’s 1907–1908 Sydney Street Directory (pp. 1286–1303).

## Verification

Rebuilt the source catalogue, project guide and Ashby study (`uv run tools/build_library.py`, `python tools/write_guide.py`, `uv run tools/ashby.py`). Independently checked raw crops of records 958, 1265, 1618, seven 1907–1908 directory scans and the Wash Brook culvert projections via a blind subagent review, then verified every reading against the full originals. `python tools/check.py --rebuild` matched all 14 generated files, `python -B tests/workflow.py` passed 5 rejection checks, and `node tests/alignment.cjs --previews`, `npm test`, `npm run test:desktop` (using `runtime/Sydney Atlas.exe`) and `npm run test:3d` all passed offline. No change to control roles or either fitted map was required.
