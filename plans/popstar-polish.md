# Secret concert polish

Completed locally on November 1, 2026. Both Claude implementation review passes are closed. No commit or push was made.

## Owner request and starting evidence

On November 1, 2026, John asked:

> Run these ideas past Claude to see if it has any suggestions for improving them, then solidify it into a plan and start building it

The five ideas are a living curtain call, clearer applause feedback, a wig-change pose and mystery-judge reveal, a preview of the opening lyric with permission to invent the tune, and a way to switch singers after a show.

The preceding browser audit completed John’s English and Hana’s Czech no-microphone shows at desktop, portrait, and landscape sizes. It observed a green native meter, small stars, an instantaneous wig change, no opening-lyric preview, and no singer-switch action at completion. The stage was identical in captures 800 milliseconds apart after each completion. The pre-polish source stopped its stage clock when scoring ended. Retained audit summaries and selected reproduction inputs are in `evidence/popstar/polish-2026-11-01/`. Real microphone behavior and subjective sound quality weren’t checked by the audit.

## Agreed implementation plan

Keep the purple-and-gold pixel stage and the short, affectionate joke. Focus on the following bounded changes rather than adding a new song, score system, or game mode.

1. **Curtain call.** Keep scoring complete after the existing four 8-second lyrics. Release the microphone immediately. Run a separate, bounded presentation clock for about 3 seconds, with confetti, a short original musical flourish, and a final bow. The audio output may finish after capture ends, then close. Back, Escape, replay, singer switch, blur, and disposal stop the flourish immediately. The result and exit controls remain usable throughout. Honor Sound off, unavailable audio, and reduced motion.
2. **Applause.** Style the existing semantic meter with squared gold and purple visuals. Enlarge the four stars. Show a brief visual crowd response and a clear earned-star state, with a short announcement once per earned star in no-mic mode. Microphone mode announces the total at the curtain call, avoiding new spoken feedback during scoring. Keep visual feedback separate from scoring, and add no sounds during microphone play that could affect the background comparison. Keep the microphone threshold mark and the distinction between live volume and accumulated no-mic applause.
3. **Stage moments.** Give the second lyric a brief wig-change pose and the last lyric a gesture toward the partner. Derive poses from the current lyric and its time. The wig stays on during later count-ins, pauses, and recovery screens. Hana’s curtain call gets a 0.8-second spotlight beat before the guest’s identity and dialogue appear together. Keep “The forest wants an encore.” as the focused heading for both singers. Put the judge’s name and dialogue in a polite status region with reserved space. The stage nameplate follows the same reveal predicate. This supersedes the original concert plan’s rule that the result heading reveals the guest. Reveal the judge even with zero stars. Replay and singer switch return the guest to shadow. Reduced motion shows the appropriate settled pose and the full result without delay. Don’t add a click gate or delay exit controls.
4. **Preparation.** Preview the upcoming lyric during the count-in, including its Czech translation when applicable. During microphone calibration, say “Read the line silently. Start singing when the countdown ends.” Keep the lyric preview outside every live region so it is available to navigate without being spoken during calibration. Replace the old “until the lyrics appear” retry instruction because lyrics will already be visible. Explain before starting that players can make up the tune. A resumed line previews the current line, not always the first.
5. **Taking turns.** Add “Switch singer” beside “Sing again” after completion. It returns to the setup screen with the other singer selected, no active microphone or music, and a fresh action token. The player then explicitly chooses microphone or no-mic play. Move keyboard focus to the newly selected singer button. Use “Hana’s taking the stage.” or “John’s taking the stage.” instead of repeating the fox-discovery headline. Keep the original return destination, sound preference, and fox/loaded-walk rules. “Sing again” keeps the current singer and mode.

## Constraints and acceptance checks

- Preserve the current saved-walk format and state, title and fox entry routes, quiz explanation, scoring thresholds, count-in retry limit, breath accumulation, 8-second card timing, and existing permission flow. No new dependencies, art downloads, uploads, recordings, or network behavior.
- Keep the microphone released at the instant scoring ends. The optional finishing sound must never retain a microphone stream or analyzer, request capture, or outlive an exit or blur. No additional game sound or automatic applause announcements during microphone scoring. Reuse the existing audio context and note generator for the flourish after stopping capture. Do not create an audio context outside an explicit start click.
- Keep all instructions, lyrics, applause controls, and exit controls readable and visible before scrolling at 1440×900, 390×844, and 844×390 in both languages. Check the longest lyric as well as setup, count-in/retry, and curtain call. Avoid layout jumps as preview, feedback, and reveal content changes.
- Keep focus visible and intentional on transitions. Keep Space held through completion from clicking replay or singer switch. Maintain existing keyboard and touch support. Honor live reduced-motion changes without altering score or timing.
- Use the current checkout and preserve all pre-existing uncommitted work. No commit or push.

## Implementation and verification sequence

1. Obtain Claude’s design feedback on the draft. Check suggestions against the real controller, renderer, markup, and event handlers, then revise the plan in place.
2. Add regressions that fail on the original behavior for the ending clock, immediate capture release with bounded output, return-to-setup singer switch, count-in preview, and synchronized reveal. Preserve old source for comparisons.
3. Implement the focused controller, stage, markup, and style changes. Use the existing frame loop and original pixel primitives. Add no persistent animation loop or unbounded event history.
4. Run focused and full tests and the production build. Check the real browser across the named screens and sizes, both singers, keyboard replay/switch, sound off, reduced motion, and generated microphone input. Separate generated-input evidence from physical-microphone evidence.
5. Freeze the implementation for Claude correctness and design reviews, using the two-reviewer gate because completion changes audio/capture cleanup. Resolve valid findings within scope. Use at most one additional targeted pass for non-trivial resolution changes, then verify and build the final output.

## Final status and evidence

All five changes in the agreed plan are built. Claude’s plan feedback added the stable result heading, deliberate singer-switch focus, silent lyric previews, and persistent wig state during recovery. Implementation review also corrected Back-button focus on reopening, earned-star announcement text, Czech preview movement on retries, the pointing gesture, and README instructions. Both implementation passes confirmed all eight packet sections and found no blockers.

Latest evidence is in `evidence/popstar/polish-2026-11-01/`:

- `completion.json`: source/build hashes, review results, and launcher assets matching the final build.
- `tests-after-03.log` and `build-03.log`: 385 tests passed, 0 failed, and the build passed. `resolution-after-01.log` records 82 focused tests. New regressions failed before their fixes, and six deliberately wrong variants failed their intended guards.
- `browser-01/`: 45 real-entry layout cases, both singers, 0/4-star results, settling curtain animation, held-Space switching, reduced motion, and generated microphone scoring with immediate capture cleanup and bounded output closure.
- `layout-resolution-after-02/`: 84 controlled-time browser cases across both languages and all three sizes, including both retries and stable preview positions. `layout-resolution-before-02.log` proves the position guard rejects the old stylesheet.
- `resolution-browser-02/`: real-entry Czech performance with exactly four nonempty earned-star messages in the document, Back focus preserved on reopening, and recorded gesture checks. Actual screen-reader speech wasn’t measured.

## Deferred findings and limits

- **Worth fixing:** after leaving a finished show with Escape while focus remains on its result heading, reopening can leave focus hidden or on the page body. `reopen-edge-01/` reproduces it in both languages against both the original and final source, using real browser layout and controlled time. It’s deferred under the final pass’s blocking-only rule. Remembered Back-button focus works. Safari mouse Back may share the edge, but Safari wasn’t tested.
- **Minor:** Czech switch wording and mixed address, retry copy’s unexplained “again,” repeated release bookkeeping while the finished screen is unfocused, a resumed wig-adjustment pose, and a documentation contraction. Original reports: `implementation-pass1-correctness.log`, `implementation-pass1-design.log`, and `implementation-pass2-review.log`.
- **Unverified:** physical microphone, real-room behavior, native permission prompts, subjective listening quality, actual screen-reader speech (including the immediate reduced-motion reveal and resumed live region), and Safari/Firefox presentation.

The [earlier audit and chronological progress record](../evidence/popstar/polish-2026-11-01/memory-cleanup-01/popstar-polish.md) is preserved locally. The November 14 cleanup removed screenshots, old builds, and most source copies. The listed result logs, current layout results, review reports, and focus reproduction inputs remain. Evidence is gitignored. These checks describe the recorded November 1 build, not future changes.
