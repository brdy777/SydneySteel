# Sydney Atlas

## Next task

**Add the 1942 Victoria Park block to the timeline.** Use the 19 February 1942 aerial to identify visible barracks, roads and the edge of the park. Add the clearest supported features to the existing map and make them selectable. Keep the same camera when switching between 1934, 1942 and the 1950s. Show 3D only for defensible building outlines.

## Evidence

Start with the Royal Canadian Air Force photograph in the Donald MacLeod Collection, 11-4 (1.1), stored as `assets/r42-1.jpg`. Its restored copy is the same exposure. Compare the waterfront photograph `assets/archive/ns/ns-5092-1.jpg` with its handwritten 1956 date. Record which visible details support each placement. If a wall is unclear, mark a site or omit it. Do not invent a construction or demolition year.

Then follow the railway and coke ovens across the creek. Compare the 2006 and 2024 aerials for the later landscape. The owner may choose a narrower area first.

## Verification

Check the park at nearby dates, click each new feature and confirm the source and date appear. Keep the shared water reference unless the photograph supports a specific correction. Run the desktop and data checks in [developer notes](WORKFLOW.md). Current gaps include incomplete building histories, partial recent roads, mixed dates in the newest view and illustrative heights.

The current viewer passed `npm run check:full` including the offline window, live reload and isolated rebuild. Desktop inspection confirmed named survey streets, a selectable St. Andrew’s Church in 3D and the 1942 aerial. Some 1934 wharves appear detached from the shared shoreline. Revisit those individual structures when waterfront photographs support a correction. Avoid moving the whole coast.
