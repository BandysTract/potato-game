# John’s extremely important dirtbike appointment

Implemented contract. The initial plan and its approval boundaries below are historical. The later course expansion is included in the current game. Retained local summaries preserve review findings and testing limits; old builds and captures were deleted during the November 14 cleanup.

## Status and approval boundary

Approved implementation plan, October 24, 2026. John approved building it and chose to keep Tommy’s instruction panels open on Esc. The [planning review record](../reviews/john-dirtbike-plan/REVIEW.md) preserves both planning passes and their findings. Current implementation progress and evidence are in [attempt 01](../evidence/john-dirtbike/attempt-01/PROGRESS.md). The implementation is available in the local preview, with 293 tests passed and the two-pass implementation review complete. See the [implementation review record](../reviews/john-dirtbike-implementation/REVIEW.md) for verification, remaining findings, and limits.

## October 24 course and character follow-up

The owner requested a longer course, a significantly more Japanese appearance for Tommy, and delivery through the desktop launcher. The routes now span the existing open meadow, with wider stop boxes and a separate landing and braking approach. Riding speed, map bounds, and collision rules stay unchanged. The earlier compact-course dimensions below describe the initial version. Follow-up verification and delivery are tracked in [the expansion record](../evidence/dirtbike-expansion/PLAN.md).

## The experience

Add a second adventure to the title screen: **“John’s dirtbike lessons.”** Hana still has her forest walk. John has an appointment with his close friend Tommy Kobyashi, the local dirtbike master and an American-Japanese wunderkind. Tommy takes three modest exercises extremely seriously. John tries to finish before supper.

Aim for **2 to 4 minutes on a first play**, including instructions, travel, and the ending. A familiar player can finish faster. The duration is a design target to measure during implementation, not a measured result or a countdown imposed on the player. Keep the whole adventure in one small part of the existing mountain meadow. Start beside Tommy and the bike, with no long introductory walk.

The joke comes from the contrast between Tommy’s magnificent coaching and the tiny course. His background is part of his character, with no accent imitation or nationality-based punch lines. He and John speak like friends. Use the spelling **Tommy Kobyashi** supplied by the owner.

Suggested opening:

> Tommy: “John. Three lessons. One mountain. Almost no paperwork.”
>
> John: “Hana thinks I’m getting potatoes.”

Keep each lesson’s instruction to one short sentence, followed by an obvious start button. Choosing John opens Tommy’s greeting, the controls, and lesson 1’s instruction. After each of the first two passes, show Tommy’s reaction and the next instruction together. The next Start button places John at the next lesson’s start, ready to ride. There’s no return trip to Tommy. After lesson 3, show graduation. Panels advance through their focused buttons, with no timed reading and no E-to-dismiss shortcut. Esc keeps the opening, between-lesson, and graduation panels open and never begins a drill.

## Three lessons, one small course

Reuse one compact course, changing its markers between lessons. Only the current route is highlighted. Markers carry numbers and distinct shapes so color isn’t the only guide.

| Lesson | What John does | What counts as passing | Tommy’s flavor |
| --- | --- | --- | --- |
| 1. Stop with dignity | Ride through one gate, then brake in a generous marked box. | Cross the gate in its indicated direction, then hold the brake while stopped inside the box for 0.4 seconds of active play. | “Excellent. The mountain remains where we left it.” |
| 2. The potato slalom | Weave through three numbered gates marked by oversized wooden potato signs. | Cross gates 1, 2, and 3 in order and in their indicated directions. No timer and no requirement to ride perfectly between them. | “You have defeated the vegetables.” |
| 3. A very small leap | Follow a short approach, roll over a low ramp, and stop in the finish box. | Cross the approach gate and ramp in order, complete the small automatic hop into the landing area, then make the same controlled stop as lesson 1. | “I have nothing left to teach you about that ramp.” |

A missed gate stays active. A bump stops the bike. If John gets stuck, **“Retry lesson”** immediately puts him at the current lesson’s start and preserves lessons already passed. Leaving the course shows a return arrow toward the active gate. There’s no damage, life counter, time penalty, star rating, or forced repeat of completed lessons.

Give the player a reason when a drill hasn’t passed. Use “Go through gate 2 in the arrow’s direction” for a missed or reversed gate, “Stop inside the box” for stopping outside it, “Hold Brake to finish” for an unbraked stop, and “Keep holding Brake” while John slows or completes the 0.4-second dwell. A small fill indicator shows the dwell, with an accessible progress label. A bump says “The bike hit an obstacle. Try another direction, or retry the lesson.” If the hop misses its landing area, reactivate the ramp and point John back to its approach. Earlier gates in that lesson stay passed. Guidance can hide optional explanatory details, but the active gate, route numbering, return arrow, pass requirements, and corrective feedback always remain available.

After lesson 3, Tommy awards a comically formal **“Permission to ride around a small meadow.”** John replies, “I’ll put it next to my marriage certificate.” Show **“Ride again”** and **“Back to title.”** Graduation completes John’s mission directly. It doesn’t run Hana’s supper or either of her endings.

The wooden potato signs, supper reference, familiar meadow, and existing musical palette connect the cameo to the game. Keep those four connections in the first version. A new dinner chapter, unlock system, collectible license, and cross-adventure reward would add work without improving the short joke.

## Riding controls and presentation

- Keep WASD, arrow keys, and the existing touch direction pad. Directions follow the screen, as they do for walking. Holding a direction accelerates toward it. Releasing it coasts briefly to a stop. Cap bike travel at the current walking speed initially, then tune only within demonstrated collision safety.
- **E means brake throughout the ride.** The touch action button says **“Brake”** and remains available during active riding even when no person or marker is nearby. Brake overrides directional input. Tommy’s panels use their own buttons. A held brake can’t start the next lesson or dismiss dialogue. Require release and fresh input after every panel.
- John is already seated on the bike. Starting a lesson doesn’t require a mounting sequence, and there’s no walking, dismounting, gear changing, manual throttle, or separate trick button to learn.
- Use a small amount of acceleration, steering lean, wheel movement, and dust to make riding feel distinct. The ramp causes a brief scripted lift of the rider and bike. Horizontal movement and collision remain on the existing ground plane. The hop never lets John cross a tree or the cottage.
- Keep the existing camera. No chase camera, shake, zoom punch, or motion blur. Reduced motion removes dust and decorative lean, and gives the hop a restrained visual treatment while retaining identical route and completion rules.
- Reuse the forest music and sound setting. A quiet, optional bike sound can follow speed, but silence must leave every instruction and pass condition understandable. Avoid a continuous loud engine over the music.
- Replace Hana’s supplies panel with **“Lesson 1 of 3,”** the current task, and three completion marks. John’s map shows one **“Tommy’s course”** destination marker and John’s position. Put names in the map legend or a callout outside the small course footprint. Keep the individual gates on the course itself, where their numbers are readable. Hide Hana’s collectible markers and task prompts in John’s adventure. Gardens and familiar scenery can remain visible as scenery.
- Translate every new title, instruction, result, help label, map label, and accessible control name into Czech and English. Language changes preserve the current lesson and progress. Inspect keyboard focus, touch controls, small-screen text, and non-color route cues. Native Czech editing remains a separate editorial check if unavailable.

## Character art

Keep John recognizable from his existing sandy-blond hair, short beard, and painted household art. Give him a helmet and riding clothes that fit the game’s illustration style. Add the riding directions the actual camera uses, a stopped pose, and a small set of lean/hop poses. Tommy needs a matching standing/coaching sheet and a portrait. He stands beside John’s starting bay. There’s one bike, ridden by John.

Inspect the existing art before authoring new sheets. Reuse the established appearance without adding source photos. Validate transparent cell boundaries, feet/wheel contact, consistent scale, direction changes, and the loop seam in normal-size gameplay. More generated frames don’t by themselves prove good animation. Don’t replace any household or dance art.

## Entry, exit, and saved progress

John’s adventure is a deliberately short, **unsaved session**. Always state the trade-off beside its title button: **“John’s lessons aren’t saved.”** Add **“Hana’s saved walk stays available.”** only when the existing Continue condition is true. Empty, invalid, unavailable, and conflicting save states keep their existing factual status without claiming a usable saved walk. Refreshing or closing the tab loses John’s lesson progress. No save-format change or new database slot is needed.

Offer John from the opening title only. After playing Hana or entering one of her study scenes, reload the page to return to the title and choose John. Completed Hana steps retain the existing save behavior. Reloading loses unsaved steps, so the existing save status remains the authority for what can be continued. There’s no new in-game character switch or Hana-to-title flow. Preserve **“Continue”** for Hana’s existing saved walk and identify it as Hana’s when both adventure choices are visible. Hana’s new-walk and replacement-confirmation flow keeps its existing behavior.

John’s start follows the title’s existing busy rules. Disable the button and refuse its action while the initial save read is pending, either the application or store is busy, or a replacement confirmation is open. Also require the intro phase, intro overlay, and unclaimed store mode. These checks belong in both the button state and the action handler, so a queued click can’t enter John during a Hana save or replacement flow. The saved preferences apply on the title when the initial read settles, before John can start. If the read is still pending, show the existing “Checking for a saved walk.” status. Once it settles, John is available even if saving is unavailable, invalid, or unsupported.

While John is active, leave the save coordinator unclaimed. John must never call checkpoint, replacement, abandon, or persistent preference-writing operations. The existing non-normal-mode guards already prevent save writes. Keep them rather than adding redundant save guards that can’t be tested independently. John’s language, sound, and guidance changes apply for the visit and never write during his ride. If the player later chooses Continue for Hana, the visit’s explicit settings choices carry over and can be saved at Hana’s next completed step, following the existing Continue policy. Returning to title rebuilds the title state without replacing or deleting the saved record, so the existing Continue flow can load it.

John’s pause menu has **“Resume,” “Retry lesson,”** and **“Back to title,”** plus the existing language, sound, help, and guidance controls. Retry immediately resets only the current drill, keeping completed lessons. Leaving an unfinished ride asks before discarding John’s session progress. Cancel preserves the current lesson. Graduation replay starts a fresh John session directly. It must never call the existing Hana new-walk flow.

Keep Scene select useful without mixing the adventures. In John’s adventure, F2 offers the three prepared lessons and graduation, all unsaved. Closing it preserves the previous ride. A jump clears previous inputs and unfinished movement. To study Hana scenes, return to title and use the existing selector. In Hana’s adventure, the current selector keeps its existing behavior.

Pause, help, map, Scene select, hidden tabs, and lost focus freeze bike travel, coasting, hop progress, and stop-box dwell. Clear held inputs on these transitions so resuming doesn’t propel John. Repeated or stale start, retry, and completion actions can’t advance two lessons or affect another session.

## Current source and implementation boundaries

Inspected baseline: `d2d0e0560579748d1f884b86038d8f2aca346951`. The working tree was clean at the start of planning. The following are source observations, not implementation claims.

| Area | Current evidence and planned change |
| --- | --- |
| Adventure rules | `src/game.js` creates Hana’s inventory and household flow, with fixed-speed screen-relative movement. Add an explicit adventure identity, defaulting existing callers to Hana. Put John’s small lesson state machine and course data in one new `src/dirtbike.js`. Branch to it before Hana interaction and completion logic. Reuse the existing collision resolver without changing Hana’s bounds, speed, radius, or obstacles. |
| World and placement | `src/world.js` always renders the player as Hana. `src/clearings.js` already defines an open meadow. Render John, Tommy, and course props only for John’s adventure. Test a provisional patch around x 16 to 24, z −37.5 to −33.5, with room to extend south within the opening if needed. The location is a candidate, pending bike-turning and camera checks. Low plants and decorative stones still spawn there. Hide them only inside John’s course, preserving the random draws so scenery elsewhere doesn’t move. Adjust the course within the existing opening rather than enlarging the map or clearing trees. |
| Art | `src/characters.js`, `src/sprites.js`, and `src/animation.js` select painted poses. Existing John art covers household and dance behavior, with no dedicated rider or Tommy assets. Add narrow rider/coach selections and wheel-contact anchoring for the wider rider-and-bike sheet. Keep existing Hana and family animation paths. |
| Application flow | `src/main.js` owns input, overlays, storage, and endings. Its frame loop currently routes any won game to supper. Keep John’s graduation in his mission state and a dedicated overlay, without setting Hana’s `phase === 'won'`. Add John routes for instructions, lesson results, graduation, retry, and title return. Keep the save store unclaimed throughout John play. Guard keyboard, touch, sound, language, and prepared-scene transitions by the active adventure. |
| Interface | `src/ui.js`, `src/style.css`, and `src/i18n.js` contain Hana-specific supplies, help, map, and dialogue copy. Add the title option and focused lesson surfaces using existing panel and focus patterns. Audit accessible names as well as visible text. Avoid a general character-selection framework. |
| Prepared scenes | `src/sequences.js` constructs Hana scenes today. Add John lesson preparation through the same real lesson constructor used by normal play, with a separate John list. Don’t prepare fictional supplies to satisfy Hana’s gates. |
| Saves | `src/save.js` accepts one exact Hana payload format. Leave its format, validator, database version, and conflict behavior unchanged. Prove John isolation through the actual application and save-store integration. |
| Audio | `src/audio.js` and `src/music.js` already select forest music by position. Reuse it with an outdoor, non-singing John state. Any bike cue must obey existing mute, pause, and cleanup behavior. No new audio dependency is required. |

Keep collision and course pass conditions separate from decoration. Gate crossing uses John’s previous and current ground positions, the required direction, and the next gate index. Don’t award a gate from proximity alone or allow one update to consume the same gate twice. Define the stop-speed threshold once in the lesson rules, and test both sides of it. Hop presentation must follow the lesson’s active simulation clock rather than an independent animation clock.

## Build sequence after approval

1. **Prove the small ride.** Recheck current source, save behavior, and instructions. Preserve the starting diff. Record fresh baseline test/build results. Add the explicit adventure identity, title entry, unsaved John route, simple bike motion, and lesson 1 with temporary geometric art. Prove title → John → braking → title → Continue Hana before investing in finished assets.
2. **Complete all three lessons.** Add ordered gates, the low scripted hop, retry, short dialogue, graduation, and John’s prepared scenes. Check the actual course with the real collision resolver and camera. Time a first run and a repeat. Cut travel or instruction text if the first run feels padded. Don’t add scoring to create length.
3. **Finish the cameo.** Add John and Tommy art, wooden potato signs, restrained motion/audio, map and help, both languages, and accessible controls. Inspect every pose at gameplay size before accepting the assets.
4. **Verify and review.** Run the acceptance checks below against a frozen production preview, preserving failed attempts and source/build identities. Run the risk-based cross-provider implementation review and resolve findings within its two-pass cap. Stop with a local result for John to inspect. Planning approval doesn’t itself authorize a commit, push, publication, or replacement of the desktop launcher’s build.

## Acceptance checks

| ID | Required evidence before implementation is called complete |
| --- | --- |
| J1 | From the real title, keyboard and touch can start John once the initial save check settles. The title’s saved-Hana reassurance appears only when Continue is available, across empty, valid, invalid, unavailable, and conflict states. John appears on the bike beside Tommy in the existing map. No potato, fairy, quiz, house, or supper prerequisite can block the ride. After a Hana walk or study scene, use the documented reload path and choose John again. |
| J2 | Each lesson passes through actual movement and brake input. Wrong-order, reverse-direction, skipped-gate, outside-box, unbraked-stop, excessive-speed, incomplete-hop, and repeated-completion cases don’t pass. Correct control cases do. Each recoverable mistake shows its specified feedback, and dwell progress is visible. A missed landing reactivates the ramp without erasing earlier gates. Passing lesson 1 or 2 opens the next instruction without travel. Only its Start button begins the next drill, with previous held input cleared. Esc keeps the opening, between-lesson, and graduation panels open. Prove that removing their close exclusion makes the check fail. |
| J3 | Bumps and map edges can’t trap John or let him cross solid scenery. Retry works during movement and a hop, retains only previous completed lessons, and clears input. Check the whole course using the real collision path, then inspect desktop and phone framing. |
| J4 | Independently open pause, help, map, and Scene select, then lose focus and hide the tab. In each case advance positive time from an intermediate ride, hop, or dwell state and verify it freezes. Resume and prove progress advances again. A stalled frame can’t teleport John through gates or grant an unseen stop. |
| J5 | Seed a valid Hana checkpoint through the real save producer. Start, replay, retry, change preferences, jump among John scenes, graduate, and return to title. Observe zero John writes and an unchanged saved record, then load the same Hana checkpoint through Continue. For a delayed read, seed English, sound off, and guidance off, hold database opening, and prove John can’t start until it settles. Then play John without changing settings, Continue Hana, complete a real Hana step, and verify the saved preferences remain unchanged. Separately hold an empty-slot New walk commit and a valid-save replacement preparation. Attempts to start John must stay refused while the original Hana flow completes or cancels normally. Cover empty, unavailable, and competing-tab storage separately. John never overwrites another tab’s Hana progress. |
| J6 | One Retry action returns John to the current lesson’s start with previous completed marks intact. Confirm and cancel leaving an unfinished ride. Check refresh loses only John’s unsaved session. Stale or repeated UI actions can’t affect a new session, advance twice, start Hana, or open the family video player. |
| J7 | Play all three drills and graduation on desktop, 390×844 portrait, and 844×390 landscape. Verify keyboard focus, touch direction plus brake together, readable route numbering, both languages, guidance off, mute, and reduced motion. Record actual first-run/replay durations and inspect art transitions. Automated navigation alone doesn’t qualify first-time comprehension or feel. |
| J8 | Run `npm test` and `npm run build` separately with unique logs, their own exit statuses, and full summaries. Complete a normal Hana forest-to-supper journey, including her existing ending choice, and focused checks of saved continuation and Scene select. Test John offline. The existing dance video remains an online dependency and isn’t needed for John. |

For deterministic new rules, pair successful input paths with failing cases that reach the same production logic. Demonstrate that removing an order, direction, freeze, or adventure-start guard makes its check fail. Don’t use a prepared graduation or assigned completion flag as evidence that normal lessons work. Retain manual judgment limits for first-time clarity, enjoyment, art quality, physical-phone behavior, and native Czech editing.

## Scope limit

The first version is one alternate playable character, one friend/coach, one bike, three tiny lessons, and one payoff. No new map, realistic vehicle physics, multiplayer, race leaderboard, persistent progression, new online service, or campaign rewrite. Expand only if the short cameo is enjoyable after playtesting.
