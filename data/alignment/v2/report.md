# Sydney 1900 · second registration

Rebuild with `uv run tools/revise1900.py`. [Open comparison](../../../alignment.html) · [Observations and interpretation](../../../docs/JUNCTIONS.md) · [Every result](comparison.csv)

Distances in metres. All three models use identical check pixels. First is the original registration. Trial is the predeclared global refit. Local limits the same adjustment to the neighbourhoods with new evidence. All points are compared with the frozen modern road network.

| Checks | Model | Count | Median | RMS | Worst |
|---|---|---:|---:|---:|---:|
| original | First | 15 | 2.92 | 6.67 | 17.71 |
| original | Trial | 15 | 2.54 | 5.72 | 17.70 |
| original | Local | 15 | 2.53 | 5.74 | 17.71 |
| new | First | 8 | 24.73 | 49.83 | 92.33 |
| new | Trial | 8 | 9.92 | 47.05 | 92.31 |
| new | Local | 8 | 9.92 | 47.06 | 92.31 |

## Individual checks

A positive change means the local fit increased the gap. New comparisons test tentative street identities as well as position. Keep them separate from the original benchmark.

| Set | District | Junction | First | Trial | Local | Change |
|---|---|---|---:|---:|---:|---:|
| original | Downtown | Esplanade × Dorchester St | 6.23 | 6.23 | 6.23 | +0.00 |
| original | Downtown | Bentinck St × Pitt St | 17.71 | 17.70 | 17.71 | +0.00 |
| original | Downtown | Esplanade × Prince St | 2.53 | 2.54 | 2.53 | +0.00 |
| original | Downtown | Charlotte St × Wentworth St | 2.92 | 2.91 | 2.92 | +0.00 |
| original | Downtown | Charlotte St × Falmouth St | 1.73 | 1.73 | 1.73 | +0.00 |
| original | Downtown | Bentinck St × Townsend St | 1.80 | 1.75 | 1.80 | -0.00 |
| original | North End | Esplanade × Desbarres St | 2.06 | 2.06 | 2.06 | +0.00 |
| original | North End | Charlotte St × York St | 3.73 | 3.73 | 3.73 | +0.00 |
| original | North End | Charlotte St × Nepean St | 4.00 | 4.01 | 4.00 | +0.00 |
| original | Whitney Pier | Jameson St × Victoria Rd | 8.13 | 7.87 | 8.13 | +0.00 |
| original | Whitney Pier | Buller St × Lingan Rd | 4.38 | 3.33 | 3.33 | -1.05 |
| original | Whitney Pier | Laurier St × William St | 0.73 | 0.98 | 0.76 | +0.03 |
| original | Whitney Pier | Laurier St × Victoria Rd | 1.34 | 1.36 | 1.34 | +0.00 |
| original | Ashby | High St × Whitney Ave | 13.10 | 2.48 | 2.48 | -10.62 |
| original | Whitney Pier | Laurier St × Lingan Rd | 0.79 | 0.86 | 0.79 | +0.01 |
| new | Whitney Pier | Gunn St × Gatacre St | 24.78 | 7.63 | 7.63 | -17.15 |
| new | Whitney Pier | Gunn St × French St | 22.38 | 3.63 | 3.63 | -18.75 |
| new | Whitney Pier | Gunn St × Lingan Rd | 8.54 | 8.34 | 8.34 | -0.20 |
| new | Ashby | Hospital St × Whitney Ave | 92.33 | 92.31 | 92.31 | -0.02 |
| new | Ashby | Terrace St × Howe St | 22.83 | 9.46 | 9.46 | -13.38 |
| new | Ashby | High St × Howe St | 24.67 | 10.39 | 10.39 | -14.28 |
| new | Ashby | Hospital St × Howe St | 88.13 | 87.20 | 87.20 | -0.93 |
| new | Downtown | Dodd St × Dorchester St | 35.46 | 35.29 | 35.46 | +0.00 |

## Diagnostics

- Extending Wentworth–Prince to Pitt gives E 716723.15, N 5113359.39 in EPSG 26920. This is 16.81 m from the modern bend endpoint and 0.94 m from the local scan placement. The extension assumes a straight street.
- At Buller and Kitchener, omitting Buller gives 53.05 m in the first fit and 15.53 m in the trial. Omitting both Buller and Gunn gives 52.84 m in the trial. The neighbourhood still depends on this pair.
- Along Whitney, straight-line High to Center distances are 423.8 m on the local fit and 426.3 m today. From High to the proposed Hospital crossing they are 243.3 and 153.5 m. Treat both Hospital pairs as unresolved.
- On a 20-pixel sample grid, maximum movement from the first registration is 70.7 m in the trial and 22.6 m locally. All 14292 samples beyond the adjustment neighbourhoods are unchanged.

## Reproduction

The comparison CSV applies all three models to the revised scan coordinates, including remeasured controls. The first viewer retains its original control readings. The [first report](../report.md) records the original inputs. SHA256 for the additional [observations](observations.csv) follows.

e4a986c321c5c947d35e592708485e6637a1adb8a91950d665eba0d39fab0961
