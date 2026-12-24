# Co se v Peci peče?

**What’s cooking in Pec?**

A gentle, illustrated browser adventure set in an imagined forest above Pec pod Sněžkou. Play as Hana, gather 6 potatoes, learn familiar Czech songs from 3 fairies, and restore gardens along a winding forest loop. Answer short quizzes from a fox, an owl, a deer, and a badger, each built on an established fact or a well-known thought experiment. Sing again at three scenic spots if you like. Come home to Hana’s husband John, their infant son Aldo, and Percy the seal point tabby, then prepare, cook, and serve dinner. Invite the singers to the kitchen window in the order you chose in the woods. Stay for Percy’s encore, or choose the family dance or Hana’s transformation into a Slavic goddess. In the dance ending, John pulls down a projector screen for Karel Gott’s “Mám styl Čendy,” and Hana, John, Aldo, and Percy dance together. Both endings are also available in Scene select. The Czech/English switch translates the whole game and preserves your progress.

The title also offers “John’s dirtbike lessons,” a short alternate adventure in the same mountain meadow. John’s close friend Tommy Kobyashi, a half American, half Japanese dirtbike master, coaches braking, a potato slalom, and a very small jump. There’s no race timer or damage. Retry the current drill whenever you like, keep the lessons already passed, and earn an excessively formal permission to ride around the meadow. The ride is designed as a brief cameo. Its first-time duration still needs player feedback.

## Play locally

Requires Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. The game runs entirely in the browser. The forest, household chapter, and original goddess ending work offline once installed. The dance ending loads an online YouTube video and needs an internet connection. No account is required. The game saves your completed steps in this browser, so you can continue a walk later.

| Control | Action |
| --- | --- |
| WASD or arrow keys | Walk in the direction shown on screen |
| E | Gather a nearby potato or answer an animal’s quiz |
| E near a fairy | Press once to listen. Press again when you’re ready for Hana to answer and earn a tear. |
| Click or tap | Walk to a visible character, potato, or garden. Use the action button or E when you arrive. |
| E at a garden | Invite singers, trace a flower path, or turn the rain channels. Choose a song you’ve learned. |
| E at a singing spot | Sing a learned song again and hear a small reply |
| E at the cottage | Go inside after gathering all gifts and restoring all 3 gardens |
| E inside | Greet John, visit Aldo, prepare the potatoes, cook, and serve dinner |
| M | Choose a destination on the map, or return to the nearest task |
| H | How to play |
| F2 | Open or close Scene select |
| Esc | Stop an unfinished song, pause, or close the current panel |

During John’s ride, WASD, arrow keys, and the touch direction pad steer and accelerate. Release them to coast, and hold E or the touch Brake button to stop. Tommy’s panels use their own Start buttons. Esc keeps the opening, between-lesson, and graduation panels open. Numbered gates and arrows show the route, and a small progress bar shows a controlled stop. John starts seated on the bike, so there’s no mounting or gear-changing step.

John’s waiting by the kitchen window. Take a step, stop, and let Percy try a paw. You can also skip straight to the walk. The helmet and concert poster open the side stories. John’s certificate hangs up for the rest of the visit if he graduates.

In Běla’s wood, choose which singer goes first, second, and third. In the meadow, trace a path or use ↑ and ↓ to choose flowers, → to advance, and ← to undo a step. Play each garden’s song when it’s ready. At the cottage, turn the channels first. After the rain song wets the roots, send the extra water down the spout or into the watering can. Open the basket to see what’s coming home.

The game starts in Czech. Choose “English” on the title screen or during play to switch languages. Touch screens have directional buttons and an action button. Use the title screen’s sound button to hear the opening theme. Music can also begin with your first click or keypress in the introduction. The sound button can mute it, and starting or replaying keeps your choice. The forest map shows available potatoes, fairies, restoration sites, and Hana’s position. A wrong song offers a clue and consumes nothing. Movement, pause, or losing focus stops an unfinished performance. Learned songs are reusable, and restored gardens stay restored. Two potatoes appear only after their garden is restored. The final rain song needs all 3 tears, and the tears remain in the inventory as keepsakes. Inside, it becomes a room plan with the five dinner steps. Release the action button between household tasks. Quizzes are optional and never block supper or either ending. A wrong answer costs nothing and comes with an explanation. Singing spots award nothing. The pause menu’s “Guidance” switch hides the optional goal details once you know the way, while prompts, the map, pause, sound, and language stay available. After serving, supper waits for you. Invite the singers in order, call everyone together, conduct freely, or choose an ending right away. There’s no combat, time limit, or failure penalty. The reduced-motion setting keeps the scenery still, lowers the projector immediately, and holds the family in still poses. It also shows the original goddess without the animated rise. Changing the setting during play takes effect immediately.

## Secret concert

Choose “Secret concert” on the title screen to play directly, then choose John or Hana as singer. Hana’s version includes a mystery guest judge, revealed at the curtain call. Choose “Switch singer” afterward to take turns. From the title menu, Back returns there and keeps Hana’s saved walk available. In Three baskets, you can play a round before answering and compare all three hiding places afterward. Your first correct fox answer in a walk adds a ticket to the secret concert below the explanation. The ticket lets you come back to the same question. A purple-and-gold pixel stage, blonde wig, original chiptune, and four original English lyric cards guide a 35-second performance. The Czech interface includes lyric translations. The other partner watches and controls applause in no-mic mode. Choose microphone play to earn applause stars from volume, or play without a microphone while the other partner holds the applause button or Space. The microphone measures volume locally. Nothing is recorded or sent, and other sounds can count.

Microphone access starts only after choosing it. Stay quiet during the count-in so the game can measure room noise with the band playing. A brief sound can repeat the count-in up to twice. A burst during the second count-in gets one final quiet reading. The count-in shows the next line. Read it silently, and start singing when the countdown ends. There are at most three 3-second count-ins. The show then uses the latest background measurement. Losing focus pauses the show and releases capture. Starting again needs a click and a fresh count-in. Sound respects your existing preference. Changing sound during microphone play repeats the count-in for the current line. Reduced motion holds the stage still. From a fox quiz, Back to the fox or Esc returns to the answered question. Choose “My ticket to the secret concert” to reopen the show before you continue walking. The concert doesn’t change supplies or the save format.

## Conducting at supper

Choose “Conduct freely” or look under the table after all three guests arrive. Tap a singer or press 1 through 4 in the order shown. Choose “Step” or press an arrow key to bring back Hana’s footstep. Try Percy followed by a step, then watch Aldo and John. “Play it back” repeats your last four calls in order. “Clear” starts a fresh line. You can play with the sound off. Returning to a saved supper starts a fresh performance and keeps your invitations.

## Saving your walk

John’s lessons aren’t saved. Refreshing or closing the page loses his session, and his ride never replaces Hana’s saved walk. Choose “Back to the title” to return to Hana’s Continue option when a usable save exists. John waits for the initial saved-walk check before starting, including when the check finishes with saving unavailable. Language, sound, and guidance choices apply for the visit. If you later Continue Hana, explicit choices carry over and can be saved with her next completed step. Hana can return through “Back to the title” in Pause, after supper, or from either ending. Pending saves finish before leaving. Study scenes and unsaved progress explain what will be lost and let you stay. Continue shows the saved location, supplies, and next task.

The game keeps one saved walk in this browser, using its local database (IndexedDB). It saves when you finish a step, including a gathered potato, a fairy’s call, a learned song, a restored garden, a quiz you’ve answered and closed, a household task, or a change to language, sound, or guidance. An unfinished song or action isn’t saved, and a reward is never given twice. Garden arrangements remain available when you close and reopen a puzzle during the same walk, but restart after a reload. Each puzzle offers hints, a reset, and “Ask Hana to finish.” Arranging a puzzle alone gives no reward. Finish the matching song, then choose where the extra water goes if you’re at the cottage. The cottage garden and your choice save together. “Continue Hana’s walk” opens the saved walk, and “New walk” asks before replacing it.

Existing walks still load. The next save includes finished calls and garden choices. If you finished the woods before the update, you can call the singers in any order at supper. A saved supper opens at the table. The choice of ending stays open. Close any tab running the previous version before continuing, since the older game can’t read newer saves.

The save stays with this browser and this address. Another browser, a private window, clearing site data, or opening the game from a different address or port may not find it, and there’s no account or cloud copy to recover it from. If saving fails, play continues and the game says that progress isn’t being saved. “Play without saving” starts a walk that won’t be saved at all. If two tabs play at once, the first to save keeps the slot, and the other tab says another tab saved a different walk instead of overwriting it.

## Study a scene

Choose “Scene select” on the title screen, pause menu, or either ending, or press F2. Choose a fairy, a garden, a singing spot, an animal quiz, a household task, or an ending. The game prepares the songs and supplies needed for the chosen scene. Each animal has a menu for its three questions. A prepared scene is a study, and progress there isn’t saved. Your saved walk stays available through “Return to saved walk.” Closing the panel resumes the previous scene without changing progress. Language and sound choices carry across scene changes.

During John’s adventure, F2 offers his three lessons and graduation instead. Closing it keeps the current ride, while choosing a prepared lesson replaces his unsaved session. Hana’s scene list remains available from the title.

## Family dance

John lowers the screen before Karel Gott’s [live performance of “Mám styl Čendy” (“I’m Still Standing”)](https://www.youtube.com/watch?v=usk0WKKoHOk) starts. Hana and John sway and step, Aldo waves and kicks from his cot, and Percy prances. The family’s dance follows actual video playback and pauses with it. Game music stops during the finale. Sound, language, replay, scene selection, and a new walk remain available.

The video uses YouTube’s embedded player and isn’t downloaded or included in the repository. The player loads only during the dance ending. Browser autoplay rules may require pressing “Play video.” If YouTube is unavailable or embedding is blocked, the game offers a retry and a link to the performance. Leaving the ending destroys its player. Reduced motion affects the game’s animation, not the recorded performance.

## Build and checks

```sh
npm test
npm run build
npm run preview
```

The production build is written to `dist/`. Serve it with an HTTP server, such as the preview command. Opening `index.html` as a local file won't run the module-based game.

On macOS, the desktop shortcut “Co se v Peci peče” or `node launcher/start-game.mjs` builds the current local source before opening the game in your default browser. Run `npm install` once before the first launch. Opening the shortcut takes a few seconds while the build runs. The address stays at `http://127.0.0.1:4187/`, so saved walks stay available in the same browser. A failed build stops the launch instead of opening an older version. Overlapping launches wait for the current launch to finish. The shortcut shows an alert if the game can’t open. Build and server details are in `launcher/build.log` and `launcher/server.log`.

## Project documentation

- [Garden, cottage, and navigation improvements](plans/three-improvements.md): implementation contract and verification.
- [Secret concert](plans/popstar-easter-egg.md): current behavior and source files.
- [Concert polish](plans/popstar-polish.md): implemented presentation contract, deferred focus issue, and testing limits.
- [John’s dirtbike lessons](plans/john-dirtbike-lessons.md): implemented lesson contract and later course expansion.
- [Animal quiz content](plans/animal-quiz-content.md): source-backed questions and answers, also used by the tests.
- [Game evolution](plans/game-evolution-implementation.md) and [storybook characters](plans/storybook-character.md): historical implementation contracts.
- [Project hygiene](plans/project-hygiene-2026-11-14.md): cleanup scope, retained records, and verification.
- [Audio sources and license](public/assets/audio/SOURCES.md): credits for the bundled recordings.

Run `npm test` for the maintained checks. The old one-off browser scripts were removed. Local `evidence/` and `reviews/` retain compact historical summaries and selected current evidence. Old builds, screenshots, audio renders, and most source copies were deleted during the November 14 cleanup. Historical records can name artifacts that are no longer present. Those folders are ignored by Git and aren’t available in a fresh clone.

## Art and cultural notes

The doorway, forest clearing, kitchen, meadow, and rainy garden in `public/assets/story/` are original illustrations made with OpenAI’s image generator. The close-ups reuse poses from the game’s existing character sheets. The Sound plugin supplied seven short effects for the potato, animals, wooden spout, and watering can. All are bundled locally.

The camera looks down at 30° on a 45° diagonal. In the woods it eases ahead as Hana walks. A fox kit can follow her after the first potato, a spotted fawn can cross the path, and a fairy can wave her wand when Hana returns. Reduced motion keeps the camera centered and skips the encounters. Tree trunks, painted fir fronds, layered birch crowns, rocks, garden beds, cottage walls, and kitchen furniture have depth. Foreground foliage fades around Hana and the nearest interaction. Decorative terrain stays off the walking paths.

Each clearing has its own look. The birch grove has pale trunks around soft shafts of light, the open mountain meadow looks out to a painted Krkonoše ridge with Sněžka, and the brook has dark roots and still reflections. Outdoor light follows Hana’s progress rather than the clock: morning, warmer light, late afternoon, then early evening as each garden is restored. Each garden answers its song note by note. In the woodland, branches unwind and mushrooms lift their caps. In the meadow, a wave crosses the grass before the flowers open. At the cottage, rain reaches the fence, the leaves, and a watering can, and the garden stays watered. Stopping a song early lets the garden ease back. Each quiz has small illustrated props, such as the fox’s three baskets or the owl’s cards, that restate the question without hinting at the answer. Animals Hana answered may look in through the windows at supper. Hana’s embroidery opens into a brief frame for the goddess ending. These props share one texture painted in code.

Fir and birch trunks have distinct bark, tapered profiles, and moss around flared roots. Occasional breezes move the branches and nearby plants while trunks stay rooted. Hana listens to each fairy before answering with painted singing poses, including hand gestures, mouth changes, and closed eyes. A glowing tear descends from the fairy and floats into a small glass jar beside Hana when the song is learned. The jar fills with each tear, closes with a cork, and tucks away after collection. Potatoes stay in her basket. Reduced motion keeps branches still, uses steady listening and singing poses, and shows the tear without travel.

Original painted character sheets and portraits were generated for the game. Owner-supplied photos informed Hana, John, and Percy’s appearance. The photos themselves aren’t distributed. Hana has golden hair with darker roots, a braid, and an embroidered blouse. John has sandy-blonde swept hair and a neat short beard, following the later photo reference. Percy has an ivory body, striped points, a ringed tail, and pale blue eyes. Other illustrated textures are drawn in code.

John’s riding poses and Tommy’s coaching poses use new painted sheets, with the existing John art as an appearance reference. The original household and dance sheets remain in use. Riding dust, lean, and the small hop are restrained under reduced motion. The course uses wooden potato signs and low props drawn in code, and its rules and ground collisions stay the same with reduced motion enabled.

Hana has directional walking animation and separate gathering, petting, singing, preparing, cooking, serving, and goddess poses. Her walk includes passing steps and a body rise timed to each footfall. Idle frames add blinking and slight cloth movement. John greets Hana and sits for supper. All three fairies and four forest animals use animated painted sheets. Fairies keep fluttering after teaching their songs. Animals turn their heads, face Hana, and breathe. The cottage uses an open front and side for visibility. Painted plaster, timber, roof tiles, woven fabric, and warm kitchen surfaces give it a consistent finish. Family conversations move into a lower panel while the camera frames Hana with John or Aldo above it. Percy can be petted without advancing dinner.

The soundtrack uses fresh arrangements of “Ach synku, synku,” “Já do lesa nepojedu,” and “Prší, prší.” The same melody data drives Hana’s humming and the background music. The title, meadow, and dinner use “Ach synku, synku,” the woodland uses “Já do lesa nepojedu,” and the brook uses “Prší, prší.” The title uses a lower clarinet lead. Animal quizzes retain the animals’ distinct original themes. Each restored garden adds one quiet accompaniment part, which joins at the start of the next loop of the melody. The kitchen brings back the sound of the player’s rain choice.

Locally bundled violin, clarinet, plucked double bass, and tambourine recordings come from VSCO 2 Community Edition under CC0. Source links, tuning information, file hashes, and licensing are in `public/assets/audio/`. Music waits up to 1 second for the recordings before beginning with synthesized instruments if loading is still in progress. If samples fail to load, the same melodies play through synthesized instruments, and the game displays a short status message. Instrument notes have gentle attacks and releases, stereo placement, and a short shared room effect. The fairy teaches each melody using recorded “la” syllables sung by buggly, released under CC0. Three edited samples retain the singer’s natural onset and pitch movement, with crossfaded sustain loops for longer notes. The fairy sings an octave below Hana to keep the recording near the singer’s range. Hana answers with a softer synthesized hum. If samples aren’t available, the fairy uses the previous synthesized vowel voice. There’s no lyric track. Music follows the browser’s audio clock. Performance completion follows elapsed game time, independently of sound or mute, while movement clamps a stalled frame to avoid jumps.

Each animal asks three questions in Czech and English, 12 in all. The fox asks about probability, the owl about logic, the deer about forest biology, and the badger about classic thought experiments. A new walk picks a random starting question for each animal. An animal moves to its next question only after you answer and close it, whether the answer was right or not. Changing language keeps the question and your answer. Each result explains the answer, and “About the question” summarizes its sources. Source links open only when you choose them. No score is kept.

The title plays on Pec and the Czech word *pec*, an oven. The mountain town, Krkonoše setting, trail-marking tradition, and regional food are real. The route, forest gardens, fairy characters, and animal characters are invented for the game. The quiz facts and thought experiments come from the sources below. The goddess is an original Slavic-inspired character, rather than a depiction of a named historical deity. Hana gathers potatoes from planted gardens. Fairy tears water her garden. They aren’t presented as an ingredient in a traditional recipe.

- [The Eastern Krkonoše municipal association](https://vychodnikrkonose.cz/informace/clenske-obce/pec-pod-snezkou) records the town’s early smelting-furnace history.
- [Pec pod Sněžkou’s official visitor website](https://www.pecpodsnezkou.cz/) describes local walks, mountain meadows, valleys, and forests.
- [The Krkonoše region’s traditional cuisine](https://www.krkonose.eu/tradicni-gastronomie) documents kyselo, a regional sourdough soup with mushrooms and potatoes, and other local potato dishes.
- [The Czech Tourist Club’s marking system](https://kct.cz/turisticke-znaceni/system-turistickeho-znaceni/) describes the colored stripe between white stripes used on Czech walking trails. The game uses blue blazes as a visual reference.
- [The regional tourism office’s autumn stories](https://www.krkonose.eu/en/autumn-trips-krkonose) describe Krakonoš and the mountain landscape. The quiz wording and family dialogue are original writing, not traditional sayings or folk quotations.

Quiz sources:

- [University of Illinois, The Monty Hall Problem](https://discovery.cs.illinois.edu/learn/Prediction-and-Probability/The-Monty-Hall-Problem/) and [MIT OpenCourseWare, class 3 solutions](https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/mit18_05_s22_class03_pset_sol.pdf), for the fox’s baskets.
- [MIT OpenCourseWare, probability lecture 4](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/6oV3pKLgW2I_transcript.pdf), for the fox’s coins.
- [University of California, Santa Barbara, social reasoning research](https://www.cep.ucsb.edu/wp-content/uploads/2023/05/Socialreas.pdf), for the owl’s card questions.
- National Park Service lichen pages for [Acadia](https://www.nps.gov/acad/learn/nature/lichens.htm) and [Grand Teton](https://home.nps.gov/grte/learn/nature/lichen.htm), and [Matter in motion](https://home.nps.gov/teachers/classrooms/matter-in-motion.htm), for the deer’s lichen and leaf questions.
- [United States Forest Service, “Wild Edible Mushrooms in the Blue Mountains”](https://research.fs.usda.gov/treesearch/download/5106.pdf), for the deer’s mushroom question. The game explains what a mushroom is and gives no foraging advice.
- Stanford Encyclopedia of Philosophy entries on [relative identity](https://plato.stanford.edu/entries/identity-relative/) and the [sorites paradox](https://plato.stanford.edu/entries/sorites-paradox/), and the Internet Encyclopedia of Philosophy entry on [the experience machine](https://iep.utm.edu/experience-machine/), for the badger’s questions.

The game map isn't a real hiking map. Czech text includes diacritics and English translations. Native-speaker editorial review hasn't been performed, including for the Czech quiz text.
