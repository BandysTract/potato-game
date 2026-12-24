# Bring the forest home

Implement the approved redesign in the locally launched game. Keep both languages, the familiar portraits, the folk songs, the two endings, and the optional activities. The desktop shortcut builds the game from the project on launch.

1. Implemented. Bring Běla’s singers to Aldo. Take a call, wait for an answer, choose an order, complete the garden, and bring the choice home. Only finished calls and rewards belong in the saved walk.
2. Implemented. Carry the choices through the meadow, rainy garden, and supper. Tie the opening, garden paths, cooking, and family concert together with painted close-ups. The player chooses when to leave supper.
3. Implemented. Make the walk easier to follow with landmark selection, tap to walk, and a basket. Give the fox a round of Three baskets, leave room to read the answer, and remember John’s graduation during the visit.
4. Verified locally. The complete scripted trip, older and newer saves, competing tabs, both languages, keyboard and simulated touch, build, and desktop shortcut passed. Local design and correctness reviews identified changes to the rain sequence, music, warnings, controls, and guide. The corrections have separate regression checks.

## Save and recovery checks

A fresh walk starts at the window. Starting over a saved walk still needs confirmation. A completed call waits for Hana’s answer even if you leave or reload. The answer earns the song. The woods and meadow save their keepsakes after the matching song. The cottage waits for the spout or watering can after the rain song, then saves the choice with the restored garden. Interrupted puzzle moves stay in the current walk only. Each kitchen step can resume separately. Serving leads to a supper you can reopen. Older suppers without singers let you invite them there. Scene select and side stories stay separate from the save. Check the real save writer and reader, including refusal of invalid choices and stale writes.
