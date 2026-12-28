# Lighthouse

A first-person mystery by **Lefei Ke and Margot**, built for NYU’s Interactive Computing course.

The lighthouse has gone dark. You arrive on the island as a lantern maker looking for Orville, an old friend and the lighthouse keeper. Follow the clues from the shore to the top of the tower. Some spirits will ask for help. Others will stand in your way.

[Play Lighthouse](https://i6.cims.nyu.edu/~lk3104/interactive/Lighthouse/index.html) · [Story and controls](https://i6.cims.nyu.edu/~lk3104/interactive/Lighthouse/demo.html) · [Asset credits](credits.html)

## Playing

Use a desktop browser with a keyboard and mouse. Headphones help you hear the changes in the weather, the building, and the rooms around you. Allow a moment for the 3D assets to load, then click inside the game.

| Action | Control |
| --- | --- |
| Walk | W, A, S, D or arrow keys |
| Look around | Mouse |
| Interact with objects | Left click |
| Solve puzzles and defend yourself | Follow the on-screen prompts for each encounter |

If a spirit blocks the stairs, revisit the current floor. A conversation or an unfinished task may explain what you need to do next.

## Run locally

From a terminal with Git and Python 3 installed:

```sh
git clone https://github.com/LefeiKe/Lighthouse.git
cd Lighthouse
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:8000/index.html) or [the project page](http://127.0.0.1:8000/demo.html). Use a local server so the browser can load models, textures, and audio. The game loads p5.js, A-Frame, and A-Frame P5 from external hosts, so an internet connection is required.

## How the game fits together

The player can reach a ghost before completing a nearby puzzle. The encounter can still happen while access to the next floor remains locked. Keeping those decisions separate lets players explore each floor in their own order.

| Where to start | What to look for |
| --- | --- |
| [index.html](index.html) and [sketch.js](sketch.js) | Scene setup, dependencies, and the main game loop |
| [architecture.js](architecture.js) and [interior.js](interior.js) | The tower and its interior spaces |
| [progression.js](progression.js), [ghosts.js](ghosts.js), and [npcDialogue.js](npcDialogue.js) | Progression conditions, encounters, and conversations |
| [teddyWorkshop.js](teddyWorkshop.js) and [woodWorkshop.js](woodWorkshop.js) | The sewing and woodcutting challenges |
| [combat.js](combat.js) and [finalBoss.js](finalBoss.js) | Combat and the final encounter |
| [coastalAudio.js](coastalAudio.js) and [interiorAudio.js](interiorAudio.js) | Environmental sound outside and inside the lighthouse |

## Credits

Lefei Ke led gameplay programming and systems integration. Margot led the story and visual design. See [credits.html](credits.html) for model, texture, and audio sources and their individual licenses.
