# Three junctions on the 1900 sheet

Review of the [original scan](../assets/1265.jpg), the [1952–1957 city plan](../assets/1639.jpg) and the frozen [modern roads](../data/alignment/roads.json). Pixel coordinates start at the upper left of each uncropped image. Distances use NAD83 / UTM zone 20N. The later street plan provides evidence of street order and shape. Its line widths and generalisation limit precise distance comparisons.

## Pitt at Bentinck

The printed North Bentinck corridor meets Pitt at approximately (1532, 1336). Its edges near Pitt run around y = 1331 and 1341. The small dotted continuation across Pitt is distinct from the solid street. The later plan near (2308, 1287) also shows Bentinck going straight from Wentworth through Prince to Pitt.

In the road snapshot, Bentinck segment 1442068 bends twice between Prince and Pitt. Its endpoint is shared with Pitt segments 1442064 and 1442067. Extend the direction of Bentinck segment 1049008 from Wentworth through Prince to the straight line between Charlotte and George on Pitt. Compare this hypothetical intersection with both the scan and the modern vertex. The direction of the shift can be checked without the scan. Neither street plan dates the bend or establishes a surveyed historical centre. Keep the modern check including its full gap. Do not warp the old block to match the bend.

## High at Whitney

The four printed block corners at High are approximately (1749, 1021), (1758, 1014), (1765, 1022) and (1757, 1030). Their centre supports retaining (1757, 1022). Modern High segments 59586 and 63357 meet Whitney segments 59587 and 61592 here. The later plan around (2415, 855) shows the order Terrace, High, Hospital along Whitney, with Howe parallel.

The neighbouring controls deserve a new reading. At Terrace the four corners are about (1701, 965), (1710, 957), (1718, 966) and (1709, 974). At Center they are (1848, 1132), (1855, 1125), (1862, 1132) and (1855, 1139). Both first readings sit towards the same side of the printed avenue. Test the centres in a separate version. Keep High out of the fit. Treat Hospital and the road paired with Howe as tentative block matches. Their names are unclear on the early sheet and the grid may include planned streets.

## Buller at Kitchener

Buller segment 67017 meets Kitchener segments 65130 and 100290. The 1900 sheet shows a second corridor labelled Mac Donald roughly 50 scan pixels along Kitchener, crossing the same sequence of Lingan, Kitchener, French and Gatacre. The later plan near (1435, 935) puts Gunn in this position beside Buller. On today's Kitchener the next junction is Gunn, about 138 m away, consistent with about 2.7 m per printed pixel. Segments 56114 and 68805 meet there. This supports a correspondence hypothesis. It does not establish a legal rename or construction date.

Test a single additional fit point there and leave the other three crossings out. Compare the result of dropping Buller alone with dropping both nearby controls together. The second result matters because the new pair can share the same error.

## Comparison protocol

Freeze [the proposed observations](../data/alignment/v2/observations.csv) before calculating the trial. Retain all existing checks. Use the same thin plate spline and smoothing of 300 as the first fit. Change only the two Whitney readings and the one additional Pier control. Report all eight new comparisons separately, including Dodd at the end of Mathew by Intercolonial as a downtown comparison. Multiple points on one candidate corridor provide correlated evidence. These checks cannot establish an absolute accuracy for Sydney.

## Result and limits

[Compare all three calculations](../data/alignment/v2/report.md) · [See the overlay changes](../previews/AlignmentChanges.png)

The readings and roles were committed at af00404 before computing the trial. The trial improved the original and tentative groups but moved areas far outside the evidence. The viewer therefore uses a local version chosen after inspecting the trial. The new comparisons are exploratory for this version. Reserve fresh locations for any further model selection.

Each changed control receives the full trial correction within 100 source pixels. It fades to zero at 250 pixels to prevent unsupported extrapolation. These are engineering bounds of roughly one to several city blocks. For each distance d use u = clamp((d − 100) / 150, 0, 1). Multiply the trial displacement by one minus the product of u²(3 − 2u) over the three centres. This keeps the original coordinate frame and leaves the rest of the sheet unchanged beyond the transition. The renderer checks triangle orientation again.

The control readings account for most of the High discrepancy. Two Laurier comparisons worsen slightly. Buller depends heavily on the nearby pair even though the added junction helps when Buller alone is omitted. A straight extension of Bentinck explains almost all of the Pitt offset. Gemini through agy independently estimated a 16.8 m shift from anonymous rounded road coordinates. The script recomputes it from the snapshot. The extrapolation depends on the stability of both street directions.

At Ashby, the two ends of the High–Center interval agree closely in length but the intermediate crossing occupies a different position. The displacement repeats on the parallel road. Possible explanations include an unbuilt subdivision, a later change of alignment or an incorrect identification. Both Hospital matches remain visible and excluded from fitting. At Dodd the station-side street layout may also have changed. Find a dimensioned plan before revising either area.

## Ashby follow-up

[Four-plan comparison](ashby.html) · [Research notes](ASHBY.md). The earlier reading missed a short branch between High and the through street. The near branch fits the location and approach of Hospital at Whitney more closely. The two prior hypotheses remain in the results for comparison.
