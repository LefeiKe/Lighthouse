# Lighthouse gameplay update — review copy

Base: LefeiKe/Lighthouse main at 0a60cd09ba2b1b113d1914032b682b9867b8e21f.
Includes Margot's environment-redesign dialogue and her exact boy ghost sprite
from 4dc9ae71d4ff16f84e83b563e77d63a8ac45e94a.

This update is an overlay, not the complete repository. It retains all your
existing models, textures, environment, movement, and furniture.

## Install locally on a review branch
1. Back up or commit any local changes. Update your main branch.
2. Create a new branch, e.g. `git switch -c gameplay-prototype`.
3. Extract the ZIP contents into the repository root, retaining images/ and
   tests/ directories. Do not delete the existing images or models.
4. Review `git status` and `git diff`.
5. Start the project with your usual local web server and open index.html.
   Run `node tests/check-gameplay-integration.js` from the repository root if
   Node.js is installed.

## Gameplay
- Scene 1: existing Orville discovery, note, and key; a lightweight local rain volume follows the player outside and stops inside the tower. Cool blue-grey moonlight, depth fog, eight drifting coastal wisps, occasional gentle sheet lightning, and wind-driven lantern flicker create a gloomy arrival. Synthesized rain, rolling ocean surf, wind gusts and occasional dock creaks start after the first interaction and fade smoothly to silence indoors. Three automatically advancing thoughts establish the mystery; story interactions cancel the opening sequence. The fog also fades at the entrance and is disabled in combat arenas.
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
  or fight (seven hits, then ghost ending).

The upper-left visual inventory keeps the key, teddy bear, scarf and blanket. The key remains displayed after use. The new sprite sheets are original generated artwork, optimized as WebP.

NPC conversations appear separately above the 3D world. Lines type out at 30 characters per second and remain visible another 1–2 seconds before advancing automatically. Short, conversational lines appear as floating cinematic subtitles without a box or emotion labels. Vengeful spirits speak in fragments and leave with urgent parting words. Only NPCs speak; the player can move during conversations. Unfinished NPC introductions stop beyond conversational range and restart automatically on return; completed challenge farewells are unaffected. Exploration hints appear only near a guardian blocking an unfinished floor and do not reveal quest details. Challenge panels contain only mechanics and objectives.

## Controls
WASD / arrow keys to move (or slide tiles when the sewing puzzle is open), mouse to look and click targets; during combat
click to fire a harpoon and dodge sea goo. Shift+G toggles developer bypass.
The staircase is freely accessible even before completing the challenge on a floor. Only the guardian at the landing blocks further progress until the challenge is complete. The ground floor has no mini-game: climb directly to the first guardian. Friendly spirits stand in natural room locations away from the staircase and use the same distance- and lantern-sensitive reveal as the vengeful spirits. Vengeful ghost arenas fade to black before teleporting and fade back in on entry, victory, and checkpoint respawn; combat and movement pause during each transition.

## Verification
JavaScript syntax checks passed individually and combined. A mocked integration
test exercises the first non-combat guardian, token gate, checkpoint respawn,
combat loss/retry/win, remote arena movement bounds, three-spirit encounter, and final noncombat guardian. Friendly and final boss modules passed separate mocked
state tests. No full browser playthrough has been performed because this local
workspace does not contain the existing large repository assets. Placeholder
primitive models are used for seal, older keeper, boss and challenge props.
Test collision, game balance, visibility, animation and both endings in the
actual project before final submission. Review and playtest the gameplay-prototype branch before merging.

## Asset optimization
All 11 original assets larger than 1 MB were reduced below 1 MB. Existing asset paths and external texture filenames were retained. The large JPEG/PNG textures were resized and recompressed, while the models received lower-polygon geometry (and smaller embedded textures for GLB assets). All 19 affected model files were successfully re-imported and their bounds checked; a browser visual review is still recommended.
