# Sydney Atlas handoff

## Next task

**Check the Dodd and Dorchester discrepancy by the former station.** Start from local atlas/integration and compare [the original](../assets/1265.jpg), [the undated blueprint](../assets/archive/ns/ns-1618-1.jpg), [the 1934 illustration](../assets/beaton1934.jpg) and [the later city plan](../assets/1639.jpg). Identify the Mathew, Dorchester and Intercolonial approaches and review the station boundary. Test whether the gap follows a changed crossing, a name mismatch or a scan reading. Record evidence and uncertainty without changing the frozen comparisons.

For Ashby, the [four-plan study](ashby.html) supports the near branch at Whitney. Seek a dimensioned subdivision or fire insurance sheet covering Brookland and Colby Place to identify the farther crossing. The Howe continuation, legal name and construction dates remain open. Preserve both failed matches. The plant and waterfront still need independent survey references.

## Evidence

- [Ashby findings](ASHBY.md) · [Readings](../data/alignment/ashby/readings.csv) · [Candidate on overlay](../alignment.html#ashby)
- [Plan](PLAN.md) · [Decisions](DECISIONS.md) · [Workflow](WORKFLOW.md) · [Method](ALIGNMENT.md) · [Second registration](../data/alignment/v2/report.md)
- Began at 8457bb4. Nova Scotia Archives 1618 and 1266 were added to the library. The first is undated. The second covers different blocks. Both are local research copies subject to rights review.

## Verification

Rebuilt the source catalogue and guide. `uv run tools/ashby.py` computed the two candidate offsets and the existing Howe result. `node tests/alignment.cjs --previews` passed offline including the narrow screen, original and revised fits, the Ashby comparison and the return link to the branch. Independently checked the anonymous Gemini arithmetic. No change to control roles or either fitted map was required.
