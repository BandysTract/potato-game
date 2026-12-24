# Project hygiene, November 14, 2026

The owner authorized updating documentation and deleting obsolete memory, unused assets, and historical evidence unnecessary for the current game. The earlier recommendations and their independent review are preserved under `reviews/hygiene-2026-11-14/`.

## Cleanup scope

- Correct stale animation details in README, add a documentation map, and record the current dance video in the evolution contract.
- Label completed implementation contracts as historical. Remove the old root plan, creative proposal, and attempt-01 handoff.
- Remove 11 superseded character images, 12 unused generation-metadata files, and the launcher’s original icon image and prompt. Keep every active character sheet and the packaged app icon.
- Remove the 12 one-off browser scripts. The maintained checks remain `npm test`, `npm run build`, and the tests under `tests/`. Keep `plans/animal-quiz-content.md`, which the quiz tests read.
- Remove 12,341 historical archive entries totaling 6,453,596,431 logical bytes. The exact manifest includes 12,381 removals across all categories, totaling 6,478,061,402 logical bytes. Logical bytes aren’t a measurement of recovered filesystem space.

## What remains

The current game source, maintained tests, package files, all active art and audio, audio credits and license, launcher app, installed dependencies, and Git history remain. Browser save data isn’t part of the cleanup. The production build is regenerated from the cleaned public assets.

About 6.28 MB of pre-existing local records remain: compact decision/review text, the current concert’s result records and deferred focus reproduction, audio source material and editing inputs, and the completed hygiene review. New cleanup records are additional. The active concert focus issue and physical-device, native-prompt, screen-reader, listening, and browser-coverage limits remain recorded in [Concert polish](popstar-polish.md).

Removed screenshots, recordings, old builds, generation prompts, and most source snapshots are deliberately discarded. Historical reports may still name them. The retained archive isn’t a complete replay package. The current game’s reproducible source and selected useful evidence take priority over keeping every past experiment.

## Memory boundary

The stale October 14 game status sits in a generated index shared with other projects. The supported memory workflow requires a targeted removal note, rather than direct edits or deletion of generated files. The cleanup requests removal of that stale entry from active retrieval while preserving unrelated projects and current concert pointers. The note doesn’t establish that consolidation has physically removed the old generated entry.

## Verification and review

Cleanup completed after both independent Codex reviewers returned no findings. All 385 tests passed, the build passed, and desktop browser checks loaded both adventures and all 24 active character images without errors. Final deletion and retained-file hashes were checked afterward. No complete playthrough or hardware check was added.

The cleanup work record is [reviews/cleanup-2026-11-14/plan.md](../reviews/cleanup-2026-11-14/plan.md). It tracks validation, the two independent Codex reviews, final deletion, and remaining limits. Exact before-state hashes and the deletion list are local to that folder. No commit or push is part of the cleanup.
