# Transfer a research session

[Resume the investigation](../docs/NEXT.md) · [Review controls](README.md) · [Git procedure](../docs/WORKFLOW.md)

## Before leaving the old workspace

1. Finish or cancel drawings. Save any private review. Clear speculative previews. Apply only supported observations that you intend to include in the map. Unsaved Atlas drafts disappear on close.
2. Record a public summary in `docs/NEXT.md` with the catalogue ID, year, marks, known evidence, remaining question and next action. Review outgoing changes. Commit and sync the branch. Record `git rev-parse HEAD` and compare it to `git ls-remote origin refs/heads/research/atlas-preview`.
3. Close the desk, Atlas and local server before copying private files. Keep `runtime/research/reviews.sqlite` and any companion files together. Preserve `runtime/research/changes/` with the matching `live-app/observations.js` revision for undo. For a reproducible property comparison keep `comparison.json` and any cached inputs from the same folder.
4. Transfer a dated backup through private storage you control. Keep the code commit and source catalogue version with the backup. Leave the machine-specific desktop profile behind. Never put this backup in the public repository. **Export JSON** is a useful inspection copy of current decisions. It omits earlier revisions and the desk has no JSON import.

## On the new workspace

1. Use [the installation guide](../README.md) or fast-forward the existing research branch. Verify the expected Git commit and run `python research/catalog.py`. Use the checkout that will actually run the desk. Worktrees have separate ignored files.
2. For the shared starting point, the tracked screening and pilot records are sufficient. If private work exists, keep the app closed and restore the corresponding files to `runtime/research/` in a fresh checkout. If the destination already contains reviews, preserve both copies and compare histories before choosing one. Do not overlay databases or combine undo stacks.
3. Start **Start Atlas with Research.cmd**. Confirm **Victoria Park and the steelworks**, **1942-02-19**, the four starter marks and the expected revision history. Set the Atlas to 1942. Reopen **Camera & Geometry** to check any restored sketches. A clean clone starts without private sketches.
4. If a workspace cannot access the private backup, keep working from the public handoff and flag missing evidence. Keep the previous workspace until the transfer is verified. For an absent public commit, check the original branch and working tree before rebuilding anything.

## Recovery history

The Kings Road base was `2a009ba`. The original phase-six archive identified `6ee384b`. Its tools, the reconstructed photo writer attributed to `91df821` and the incomplete window bridge were recovered in `6fc7d1f`. Two redacted version checks were reconstructed. `e8f2e70` added the paired controls and test. `180fbce` added the GitHub workflow. `915ce6a` preserved the first camera and sketch checkpoint. Cloud-only identifiers are provenance, not guaranteed checkout targets. Use the current tracked branch for development.
