# Sydney Atlas and Archive Desk

Run **Start Atlas with Research.cmd** in this checkout. The console hosts the desk locally. Keep it open until you close the Atlas. Reopen a hidden desk from **Archive desk** on the map. Use **Start Sydney Research.cmd** for standalone review.

## Resume with the Victoria Park photograph

The first item is the 19 February 1942 exposure. Compare the long buildings behind the tree line with a second independently dated view. The restored scan is the same exposure. The original review notes and marks are in the Review and Evidence tabs.

1. Save photo reviews with **Save**. The **Atlas** tab has separate drafts. Pick controls become available after the map loads.
2. Set the map year, then use **Pick a pin** for an approximate subject location or **Pick a feature** for a unique named feature. Click on the Atlas. Escape cancels the pick.
3. Enter a place name and evidence. **Preview** temporarily shows the selection. **Clear preview** returns to your earlier view.
4. **Apply to research copy** requires a preview of the same edit, a dated photo, a matching year and a note. It replaces an earlier entry for the same source and year. **Undo** reverses the latest matching edit. Save reviews and apply any desired drafts before closing.

## Preservation

Development now tracks the public GitHub branch research/atlas-preview. See [the Git workflow](../docs/WORKFLOW.md). The base is 2a009ba. Local commit 6fc7d1f combines the original phase-six package with reconstructed changes attributed to 91df821 and the later unfinished pairing. Two version-check expressions were reconstructed from context. These are new commits, not the original cloud history. The next commit adds the Atlas tab and readiness checks. The guide's older research commit references refer to the original cloud repository.

Keep live-app/observations.js and the entire runtime/research folder together. Git does not include the review database, undo history, desktop profile or cached property snapshots in that folder. Close both windows before backing them up. The initial backup does not include future edits. The property comparison was rebuilt locally from the public queries. Private cloud reviews, if any, still require a separate export. Preserve the other workspace until compared.
