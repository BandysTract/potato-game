# Secret concert

Completed locally on November 1, 2026, on `main`. The latest presentation contract, verification, and deferred findings are in [Secret concert polish](popstar-polish.md). The November 1 code and delivery checks are recorded in `evidence/popstar/polish-2026-11-01/completion.json`. Current cleanup checks are linked from [Project hygiene](project-hygiene-2026-11-14.md). Existing uncommitted work was preserved. No concert commit or push was made.

## Owner decisions

Original request, October 31, 2026:

> Please add an easter egg where if Hana gets the first animal's quiz correct, she's launched into an 8-bit-style minigame where I have to sing like an early 2000s disney child star. Write it as a plan, run it through the cross-provider review gate to improve it (Hana is a big fan of Hannah Montana) in place, and then build it either here or in a fresh session if you'll get better results there.

Singing preference:

> Use the microphone, with a no-mic fallback.

Later requests added title-menu access, John/Hana singer choice, Hana’s mystery judge, and the [polish pass](popstar-polish.md).

## Current behavior

- Enter from “Secret concert” on the title screen or the first correct fox answer in a loaded walk. Any rotating fox question can trigger it. The fox flag is transient, so a restored walk can discover it again. Title entry waits for saved preferences and leaves the saved walk and fox discovery available.
- Back or Escape returns to the entry point. Fox entry preserves the answered quiz and its explanation. “Back to the concert” stays available until “Continue walking” finalizes the quiz. The concert changes neither walk progress nor the save format. A new walk or Scene select replaces the old concert. John’s dirtbike adventure stays separate.
- John is selected on a new visit. Either partner can sing four original English lyrics, with Czech translations and localized cues. The other partner controls no-mic applause. Replay keeps the singer and mode. “Switch singer” returns to setup with the other singer selected and focused, then requires an explicit mode choice.
- Use the original purple-and-gold pixel stage, synthesized melody, wig pose, final gesture toward the partner, gold meter, and larger stars. Players can invent their tune. The count-in previews the current lyric silently. Singing starts when the countdown ends.
- Hana’s guest remains anonymous during play. The stable curtain heading is “The forest wants an encore.” After 0.8 seconds, the dialogue and stage nameplate reveal Miley Cyrus, even at zero stars. Reduced motion shows the settled result immediately. Replay and singer switch restore the shadowed guest.

## Timing, scoring, and resources

- Four 8-second cards award one star each after 2 accumulated seconds of applause. Breaths retain progress. Microphone applause measures volume, and other sounds can count. No-mic applause uses a held button or Space. Only no-mic play adds earned-star announcements during scoring.
- A 3-second count-in measures the full latest background peak with the band playing. A burst in either of the first two readings can request another reading, with at most three readings and 9 seconds total. The final reading always starts play. Threshold: `max(.012, peak * 1.6 + .006)`. Keep the full latest peak, even after a noisy final reading. Sound changes in microphone play repeat the current line’s count-in and preserve earned applause.
- Microphone and audio startup begin only from the player’s start click. No recording, upload, speech recognition, or microphone-to-speaker connection. Denial and device/audio failures offer no-mic play and exit. Pending attempts reject late results and stop late tracks.
- Blur pauses active play and releases resources. Permission-dialog blur can leave a pending request alive, but a grant received while unfocused is immediately stopped. Hiding the page cancels pending capture. Resume needs a click and fresh count-in. Same-mode recovery retains the current lyric and earned applause.
- Scoring completion releases microphone tracks and capture nodes immediately. A separate 3-second curtain clock finishes confetti, an original musical flourish, and a bow, then closes the existing audio output. Exit, replay, switch, blur, and disposal stop the flourish immediately. Muting, unavailable audio, and reduced motion remain supported.
- Card timing and note selection use capped visible time. Unfocused play cannot advance or score. Held input clears on blur, cancellation, and language changes. A caught Space press remains suppressed through completion until keyup, preventing accidental action-button clicks.

## Where to look

- Controller, scoring, lyrics, and audio: `src/popstar.js`.
- Pixel stage: `src/popstar-stage.js`. Markup, copy, and styles: `src/popstar-ui.js` and `src/popstar.css`.
- Entry, return, and input routing: `src/main.js` and `src/ui.js`. Regression coverage: `tests/popstar*.test.js`.
- Latest evidence: `evidence/popstar/polish-2026-11-01/completion.json`. It records 385 passing tests, a successful build, 84 resolution layout cases, final reviews, and matching launcher assets. Browser-generated microphone input is separate from physical-device evidence.
- Still deferred: the existing Escape/reopen focus edge and minor notes listed in the polish plan. Physical microphone, real room, native prompts, subjective sound quality, screen-reader speech, and Safari/Firefox presentation remain unverified.

## Historical evidence

The [original plan and chronological review record](../evidence/popstar/polish-2026-11-01/memory-cleanup-01/popstar-easter-egg.md) are preserved locally with hashes in `before-manifest.json`. Earlier evidence is under `evidence/popstar/`: `autonomous-validation-01/`, `echo-fix-01/`, `second-countin-fix-01/`, and `title-launch-01/`. Compact summaries retain superseded approaches, review decisions, and their verification limits. The November 14 cleanup removed old builds, screenshots, generated audio renders, and most source copies. The latest result records and the deferred focus issue’s reproduction inputs remain. Evidence is gitignored and local to this checkout.
