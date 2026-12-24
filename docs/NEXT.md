# Sydney Atlas handoff

## Next task

**Identify the unnamed cross street between High and Center in Ashby.** Begin from the current local atlas/integration tip and review the [investigation](JUNCTIONS.md). The two Hospital Street hypotheses are the largest misses in the new group.

1. Inspect the four printed blocks around (1812, 1085) on [the full sheet](../assets/1265.jpg). Compare High, Whitney, Howe, Brookland and Center with [the later city plan](../assets/1639.jpg) and the modern network.
2. Find a dated subdivision or survey plan with block dimensions. Check whether the printed road was proposed, moved or omitted. Measure offsets along and across Whitney and corroborate the relative position on the parallel road. Preserve both failed matches.
3. Record dated evidence, pixel references and any remaining ambiguity. A supported street identity or a clear gap in the available evidence is a useful outcome. Keep both registrations intact and reserve independent checks before another revision.

Follow with Dodd by the station, an independent Whitney Pier reference beyond Buller and Gunn, then the works and waterfront. The latter remain unverified. Avoid individual building placements based only on street agreement.

## Evidence

- [Plan](PLAN.md) · [Decisions](DECISIONS.md) · [Workflow](WORKFLOW.md) · [Method](ALIGNMENT.md)
- [Switch between fits](../alignment.html) · [Visual changes](../previews/AlignmentChanges.png) · [First report](../data/alignment/report.md) · [Second report](../data/alignment/v2/report.md) · [Every comparison](../data/alignment/v2/comparison.csv)
- Started at 4a14b8f. Observations frozen in af00404. Local overlay implemented in 6f3751a. Retired viewer removed in a56f3fe. Both comparison rasters share the same grid. The project remains local pending rights review.

## Verification

On a clean checkout at a56f3fe, `npm run check:full` reproduced all 13 files, passed five rejection cases and passed the overlay, Atlas, Sydney Atlas.exe and standalone 3D tests. `npm run test:3d` also passed independently. Gemini through agy checked the straight-line estimate using anonymous coordinates. See the investigation for assumptions.

Visual review found that using rounded gaps in the viewer changed one median by a centimetre. Both versions now use medians computed before rounding. `uv run tools/revise1900.py` and `node tests/alignment.cjs --previews` passed with both displayed medians checked. No hosted run or publication was attempted.
