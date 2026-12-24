# Three improvements to the Pec adventure

Date: November 15, 2026.
Status: Implemented locally and reviewed. Final integrated suite: 430 passed, 0 failed. Production build passed. No commit or deployment.

## Owner request

“Make a plan to implement all three improvements. Submit the plan through the cross-provider review, running it locally here in Codex if that fails.

Then commission builder agents to execute the plan.”

The three accepted directions are more interesting uses for Hana’s songs, a warmer and more consistent cottage illustration, and easy access to the walk, riding lessons, and concert.

## Scope and starting evidence

The current source and browser scene inspection establish the starting points:

- `src/game.js`: learning, gathering, and cooking run after a single action. Garden restoration chooses a song and then runs a performance. Existing restoration animations, repeatable singing spots, animal quizzes, and family moments already exist and should be preserved.
- `src/ui.js` and `src/main.js`: the title lists the three activities, but Hana has no return-to-title action. John already has one. The concert falls below the initial 1280 × 720 title-panel view.
- `src/world.js`: the cottage already has furniture, herbs, a rug, window light, and family characters. The art work improves their visible treatment and composition rather than claiming those details are missing.
- `src/save.js`: completed gardens are stored in `restoredSites`. The exact save format rejects extra fields. Old saves, the single save slot, conflict checks, and completed-step checkpoints must continue to work.

The task baseline is the current working tree, including pre-existing uncommitted work, not Git HEAD. Source and test copies and hashes are in `reviews/three-improvements-2026-11-15/baseline/` and `baseline-manifest.json`. Do not reset or overwrite unrelated changes. No commit, push, publication, package installation, or launcher configuration change is authorized by this plan.

## Product contract

### 1. Three small garden puzzles

Add one illustrated, untimed interaction to each existing restoration site. These are close-up views of objects in the garden, reached through the existing garden action. They supplement the existing song and visible restoration rather than creating a separate game mode.

- Woodland: untangle three overlapping branches. The player lifts an exposed branch, then the branch beneath it, until the passage is clear. Trying a covered branch explains which branch lies over it and makes no destructive change. Běla wants the small woodland creatures to reach the garden again.
- Meadow: choose a connected trail of three planting spaces across a small grid from the path to the potato bed. Tapping a chosen space removes it. A clear source, destination, blocked spaces, and remaining seed count make the task visible. Jitřenka wants a trail that lets visitors avoid trampling the flowers.
- Cottage: turn three short channel sections to connect the rain inlet to the dry roots. A preview shows where water can currently travel. Rusalka asks Hana to give the rain a path into the garden.

The exact small boards and initial arrangements are fixed, deterministic, and solvable. Each puzzle has an illustrated state, concise instructions, Reset, a progressive hint, and a direct “Help me finish” option. Help completes the arrangement and still lets the player start the song. There is no timer, score, inventory cost, microphone requirement, punishment, or dexterity test.

After arranging the objects, the player chooses a learned song and starts the existing performance. A wrong song keeps the arrangement, gives the existing clue, and consumes nothing. Restoring the site still requires its correct song, and the cottage still requires all three tears. Only a completed correct performance adds the site to `restoredSites` and makes its potato available. Merely opening, arranging, requesting help, or leaving a puzzle grants no reward.

Puzzle arrangement is temporary session state. Close and reopen at the same unfinished site keeps the arrangement during the current walk. A reload or prepared scene can start an unfinished arrangement over. Explain that unfinished arrangements restart after reload. Reuse the visit’s actual save status for completed gardens. Never promise saving in study, deliberate unsaved, pending, failed, or conflicting states. A particular restoration is saved only if it is present in the committed record; the store’s general `saved` flag alone is insufficient. Already restored gardens from old saves remain restored and never demand a puzzle again. Do not change the serialized save format or add storage writes for individual moves.

Use native buttons for every move. Keyboard and touch expose the same actions without dragging. Selected states and connections use shapes and text as well as color. Announce useful changes without narrating animation frames. Escape closes the puzzle safely, blur pauses play, language switching preserves the board, and reduced motion uses still changes. Keep the existing scene selector able to open all three unfinished gardens with their songs and supplies ready.

### 2. Cottage illustration and family framing

Keep the existing painted characters and world style. Improve the cottage exterior and interior through code-generated textures, shaped geometry, and bounded decorative details. No new generated character sheets are needed.

- Replace the most conspicuously flat cottage and furniture surfaces with visible wood grain, plaster variation, softened edges, and restrained painted shading.
- Add embroidered curtains, a small set of kitchen objects, and warm pools of light that remain legible at normal play size. Improve existing herbs, textiles, and furniture where reuse is clearer than adding more objects.
- Preserve the door, five household targets, Percy, and the central walking routes. Decorative props stay behind interaction positions or on existing surfaces. Do not add collision changes or shrink the available walking space.
- Bring the family closer in frame during the John and Aldo conversations and preparing, cooking, and serving. Use existing camera framing when it already serves the moment. Preserve the positions and visibility required by the dance and goddess endings, and avoid camera jumps when a moment ends.
- Keep the family visibly unobscured while dialogue is open. The orchestrator owns a family-specific dialogue treatment in `ui.js` and `style.css`: reuse the existing transparent, bottom-aligned conversation pattern where practical, with a bounded scrolling text panel and no backdrop blur over the family. Coordinate the free upper scene area with the art builder’s camera framing. At all three planned viewport sizes, readable opening choices and reply text must coexist with visible Hana and the conversation’s John or Aldo figure.

Implementation detail under the same visibility contract: if Hana’s sprite overlaps John at the existing interaction position, use a small display-only stance offset. Do not change gameplay coordinates, collision, targets, or ending positions. Check the first frame and eventual return after leaving the conversation, plus reduced motion. Family dialogue styling may live in a small dedicated stylesheet imported by the game.

Success is a visibly warmer, more consistent home at the same game scale. Compare before and after captures of the exterior, full interior, John, Aldo, and cooking. Use the real game, no screenshot-only styling. Keep motion restrained and honor reduced motion. Allocate textures and decorative objects once, never on each animation frame, and dispose of new resources through the existing world lifecycle.

### 3. Compact activity menu and safe return

Make the title a compact activity menu with Hana’s walk, John’s lessons, and the secret concert all discoverable immediately on a 1280 × 720 desktop. Continue Hana’s walk is the primary action when a usable save exists. New walk remains distinct and retains its existing replacement confirmation. Keep a short introduction and move detailed instructions to How to play. At 390 × 844 and 844 × 390, use a compact responsive arrangement with deliberate scrolling only where needed and no clipped actions.

Show a concise saved-walk summary beside Continue: saved region or house location, potato and tear counts, and the next task. Derive it from the validated saved record, not the live temporary scene or current unsaved position. At supper, say the ending choice is ready. Do not invent timestamps or claim unsaved movement was saved.

Add “Back to the title” to Hana’s pause menu and completed ending surfaces. Cover ordinary play, study scenes, saved supper, and unsaved or failed-save visits. Returning to the title does not erase or replace the stored walk. Pending saves must settle before the current walk is discarded. If saving failed, a conflict occurred, or completed progress would be lost, explain the loss and offer an explicit leave action and a safe stay action. A declined or cancelled leave retains the current scene. Guard repeated clicks and stale asynchronous results.

At the title, restarting John or the concert must work after returning from Hana without a page reload. Returning from those activities must keep Continue available whenever a valid save can be safely read. Preserve explicit language, sound, and guidance choices. Leaving the concert still releases microphone capture and pauses/stops its audio through the existing cleanup. Do not add microphone prompts or change concert scoring.

## Builder ownership and integration

After the plan review and resolution, commission three builders in parallel. They share the checkout and must not revert each other’s work.

1. Gameplay builder owns `src/garden-puzzles.js`, `src/garden-puzzle-ui.js`, `src/garden-puzzles.css`, `src/game.js`, `src/data.js`, `src/sequences.js`, and focused puzzle/model tests. Keep puzzle translations together in the new presentation module to avoid concurrent edits to the main dictionary. Supply a small rendering/event interface for the existing overlay. Communicate its exact imports, events, and state fields to the orchestrator.
2. Navigation builder owns `src/main.js`, `src/ui.js`, `src/style.css`, `src/i18n.js`, and navigation/entry tests. `src/save.js` may receive a narrowly necessary lifecycle method only if existing methods cannot safely return to the unclaimed title state. No save-format change. Coordinate any shared test harness edit with the orchestrator.
3. Art builder owns `src/world.js`, `src/forest-art.js`, `src/prop-art.js`, `src/framing.js`, and focused presentation tests. Keep garden puzzle rendering in the new puzzle module separate from world changes. Preserve existing renderer, camera, and ending behavior.

The orchestrator owns integration of the puzzle interface into `main.js` and `ui.js` after the navigation builder releases those files, README changes, this plan, review records, full verification, and browser inspection. Builders verify their own work and report exact commands, exit statuses, changed paths, and limits. They do not spawn reviewers or commit.

## Verification and review gates

- Run the current suite first and retain its direct exit status and full summary. Run each later check alone with a fresh output log. Do not use a pipeline or trailing echo as a verdict.
- Puzzle checks use real game entry, movement/interaction, correct and incorrect songs, each valid solution, blocked moves, reset, hint/help, cancellation, duplicate input, and restored-site entry. Test that opening or solving a board alone cannot award a garden. Round-trip existing saved states through the unchanged serializer and validator. Demonstrate key new guards reject the tempting wrong variant or fail against the preserved baseline.
- Navigation checks use the actual entry harness and save store: normal return and Continue, pending checkpoint, failed checkpoint, declined leave, conflict with another tab, study return, deliberate unsaved play, finished supper, repeated leave clicks, and a stale asynchronous callback. Verify return to John/concert and back to Hana without reload and without replacing the save. Summary text must match the record actually offered by Continue.
- Check puzzle saving copy in study, deliberate unsaved, pending, failed, conflict, and committed states. Include a held restoration checkpoint and a committed positive control. Copy must not claim a live restoration is saved before the stored record contains it.
- Run the complete test suite and production build after integration. Inspect the task diff against the preserved working-tree baseline, not only HEAD.
- One browser owner inspects the integrated build after edits stop. Check Czech and English at desktop, portrait, and short landscape sizes. Check visibility before clicking, because automated clicks may scroll hidden actions into view. Exercise all three puzzles through their actual UI, save/return/continue, and activity switching. Inspect initial and largest puzzle states, hints, completed boards, save warnings, and keyboard focus after closing.
- Compare real before/after cottage views. Exercise family conversations, cooking, both endings, and reduced motion. Capture John’s and Aldo’s opening choices and reply states with the dialogue open in both languages at all three planned viewport sizes. Automated tests establish behavior, not whether an unobserved person finds a puzzle enjoyable. Native-speaker editorial review, physical microphone behavior, and all-browser coverage remain separate limits.
- Plan review uses correctness and design reviewers because the plan affects saved progress and multiple systems. Attempt the installed cross-provider command first. If it cannot review Codex’s work, use the owner-authorized local fallback without changing cross-provider settings or impersonating another provider.
- After implementation and local verification, run the two-reviewer gate on the integrated change. Freeze the source while both reviewers inspect it. Resolve every valid blocking finding and in-scope worth-fixing finding. If resolution adds non-trivial logic, spend one targeted second pass on that delta only. No third pass.

## Progress

- [x] Inspect current source and selected browser scenes.
- [x] Preserve the working-tree baseline.
- [x] Complete and resolve plan review. Cross-provider command could not start a Codex session. Local correctness and design pass 1 findings were resolved, and targeted design pass 2 found no issues in the resolution delta.
- [x] Commission and integrate the three builders.
- [x] Complete tests, build, and browser inspection.
- [x] Complete implementation review and closeout. Local correctness and design pass 1 found one shared family-overlap defect. The signed stance fix and real-movement regression passed targeted pass 2 with no findings.

## Delivery evidence

The three builders completed their owned work, and root integrated and checked it. Final runs are `reviews/three-improvements-2026-11-15/integrated-tests-03.log` and `integrated-build-03.log`. `implementation-resolution.md` records review resolution, and `browser-checks.md` records observed English/Czech layouts and flows. Frozen review packets, snapshots, and complete reports remain in the same ignored local review folder.

Browser checks used the in-app Chromium browser at desktop, portrait, and short landscape sizes. Hardware audio, physical touch, screen-reader behavior, other browsers, and native-speaker Czech review remain unverified. Save and camera tests establish their modeled boundaries, not those physical checks. Existing save format and pre-existing work were preserved.
