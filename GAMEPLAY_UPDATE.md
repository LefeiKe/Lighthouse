# Lighthouse — playable release

Run the repository through a local web server and open `index.html` in a desktop browser with WebGL support. The opening narration is followed by the “Click to open your eyes” prompt; this interaction also enables browser audio. All story stages and staircase challenges are active.

The development branch retains its stage-selection and testing tools; the release does not expose those controls or URL-based bypasses.

## Gameplay
- Scene 1: existing Orville discovery, note, and key; a lightweight local rain volume follows the player outside and stops inside the tower. Cool blue-grey moonlight, depth fog, eight drifting coastal wisps, occasional gentle sheet lightning, and wind-driven lantern flicker create a gloomy arrival. Synthesized rain, rolling ocean surf, wind gusts and occasional dock creaks start after the first interaction and fade smoothly to silence indoors. Four fading thoughts establish the mystery, followed by the “Click to open your eyes” prompt, blinking, gradual focus and the boat approach. The fog also fades at the entrance and is disabled in combat arenas.
- Scene 2: sea-goo clues.
- Scene 3: first guardian blocks the player until its angry warning finishes, then fades.
- Scene 4: child ghost on floor 8; click the child to open a sewing-themed 5×5 directional merge puzzle, combine identical stages until the completed bear flies into the inventory. Four starting tiles are spawned. Only stages 1 and 2 spawn; stages 3–6 require merges. Close and reopen to resume.
- Scene 5: first dark combat arena reached from floor 8; survive seven waves from one spirit.
- Scene 6: former keeper on floor 16; collect three bundles of firewood in
  45 seconds, use the chopping block for six timed chops with progressively smaller target zones (27% to 7.5%), light the hearth, return to receive the scarf.
- Scene 7: second dark combat arena reached from floor 16; survive twelve shots from three spirits.
- Scene 8: seal on floor 24; three bell memory rounds (3, 4, 5 notes).
- Scene 9: a final noncombat guardian explains the mistaken identity and warns of the danger above.
- Scene 10: lantern room; reason with monster (all three gifts, relight beacon)
  or fight (twenty hits, then ghost ending).

The upper-left visual inventory keeps the key, teddy bear, scarf and blanket. The key remains displayed after use. The ghost sprite artwork is integrated alongside the illustrated item sprites.

NPC conversations appear separately above the 3D world. Lines type out at 30 characters per second and remain visible another 1–2 seconds before advancing automatically. Short, conversational lines appear as floating cinematic subtitles without a box or emotion labels. Vengeful spirits speak in fragments and leave with urgent parting words. Only NPCs speak; the player can move during conversations. Unfinished NPC introductions stop beyond conversational range and restart automatically on return; completed challenge farewells are unaffected. Exploration hints appear only near a guardian blocking an unfinished floor and do not reveal quest details. Challenge panels contain only mechanics and objectives.

## Controls
WASD / arrow keys to move (or slide tiles when the sewing puzzle is open), mouse to look and click targets; during combat
click to fire a harpoon and dodge sea goo.
The staircase is freely accessible even before completing the challenge on a floor. Only the guardian at the landing blocks further progress until the challenge is complete. The ground floor has no mini-game: climb directly to the first guardian. Friendly spirits stand in natural room locations away from the staircase and use the same distance- and lantern-sensitive reveal as the vengeful spirits. Vengeful ghost arenas fade to black before teleporting and fade back in on entry, victory, and checkpoint respawn; combat and movement pause during each transition.

## Verification

Run the automated checks from the repository root with Node.js:

```sh
for test in tests/check-*.js; do node "$test" || break; done
```

The release passed 24 automated checks covering opening, progression, inventory, dialogue, minigames, combat, environmental behavior, both endings and release startup. The full game and final visual appearance should still be playtested in-browser.

## Asset optimization

Seven large GLB models were compressed by resizing or recompressing embedded textures, with geometry and material definitions kept intact. Model paths are unchanged. Identical redundant copies of the boat and relocated seal sheet were removed from the release; their active paths remain available. See CREDITS.md for asset attributions.
