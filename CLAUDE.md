# Climb the Ladder: working rules

Read this before touching code or art. It records what the project owner already approved, so nothing has to be corrected twice. Details live in `docs/ART_BIBLE.md`, `docs/LEVEL_DESIGN.md`, `docs/GDD.md` and `docs/ARCHITECTURE.md`.

## Hard rules

- Never commit, push, tag or release without the owner's explicit approval. One approval covers one commit. Leave changes in the working tree and report what is ready.
- Zero comments in code (enforced by the `local/no-comments` lint rule).
- All code and docs in English. Spanish only in `content/locales/es.json`.
- No API keys, tokens or credentials in the repo. No telemetry. No localStorage or network calls for progress.
- No franchise names, characters or art. References only inform mood and density.
- Clean Architecture boundaries are enforced by lint and `tests/architecture`.

## Stack and commands

Phaser 4, React, strict TypeScript, Vite, Arcade physics, Tailwind for React UI only. Dev server on port 3000.

| Command                                                                         | Purpose                                                |
| ------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `npm run dev`                                                                   | Dev server                                             |
| `npm run assets`                                                                | Regenerate the SVG scenery from `tools/assets/forest`  |
| `npm run assets:vendor`                                                         | Slice the hero video and slime sheets (needs `ffmpeg`) |
| `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` | Full check before reporting                            |

## How the game must look

Style: a lush, dense, hand-drawn forest with a mystical and mysterious mood. Full rules in `docs/ART_BIBLE.md`.

- Dark greens under a teal haze, glowing spores, soft moonlight. Bright all-green was rejected because the actors disappeared into it.
- Foliage is dense, opaque and layered (sky, distance, far, rays, mid, near, level bushes, foreground fronds). Never washed-out transparent bushes.
- Everything behind the actors is darker than the actors. The wizard and the slimes must pop.
- One style only: every scenery asset comes from `tools/assets/forest` (`lush.ts`, `lushBackdrop.ts`, `terrain.ts`, `items.ts`). Never mix in vendor or older art.
- Terrain is mossy castle stone bricks, never dirt, with tall grass on exposed tops. The grass is part of the tile, so it draws behind actors.
- Feet stand where the green strip starts: `GROUND_INSET = 18` below the tile top (`levelDecor.ts`), hero `FEET_DROP = 16` (`Hero.ts`). Enemies, the checkpoint stone and the goal use the same line.
- Enemies walk on exactly the same line as the wizard's feet, in front of the grass: `ACTOR_FEET = 27` below the tile top (`levelDecor.ts`), applied to every enemy body. Check it side by side with the wizard in a screenshot.
- Rune, spent and cracked blocks are full squares without grass. On a block the hero's boots rest exactly on its top edge (`BLOCK_FEET_DROP = -13` in `Hero.ts`), never sunk in.
- Thin platforms are mossy logs with rounded end caps. His boots rest on the top edge of the wood, just below the grass (`LOG_FEET_DROP = 8`). They are one-way: the wizard jumps up through them from below and lands on top, as in classic layered platformers. Rune and cracked blocks stay solid so they can be hit from below.
- Nothing floats: plants only on tops with solid neighbours on both sides, vines hang from a visible underside, fronds hang from above the screen.
- Pits fade from transparent at the lower side's ground line into solid black. No black rectangles above the ground.

## How the game must feel

- Controls: arrows move, Up jumps, Shift plus arrow runs, Z shoots. Only Z shoots.
- Jump: about 4 tiles walking and 4.4 running (`movementTuning.values.ts`: jumpVelocity 1154, riseGravity 2600, fallGravity 4200). Level geometry must match; 5 tiles up needs a step. The jump envelope validator uses the same tuning.
- Physics runs once per render frame (`fixedStep: false`, `fps.min 30`) so motion stays smooth on 144 Hz screens.
- Hero sprites come from the green-screen video via `tools/vendor/heroVideo.ts`. Run speed drives the run animation's time scale.
- Attacking while walking or running keeps the legs running (`runLegs` sheet plus the cropped attack top). The bolt spawns at the staff tip on the swing's forward frame.
- Enemies from video (Mossgrub, Thornback) are sliced by the same pipeline with a stricter chroma key (`key` in `CREATURE_VIDEOS`, `importPacks.ts`) so green moss is not keyed out, plus a brightness lift and a soft glow so they read against the dark forest. Thornback uses the charge behaviour: it curls up and rolls at the wizard.
- Bolts fly straight with small hops along the ground and die on walls and enemies.
- Power-ups fly to the wizard and are absorbed. Collected items and used blocks stay collected after a respawn; enemies respawn.
- Font: Grenze Gotisch, self-hosted. No all-caps blackletter in the HUD.

## Self-review before reporting

Run the game and look at full-size screenshots of the title and of every screen of each level. Check each item:

1. Feet of the hero, enemies and props on the grass line, and on top of blocks. Every enemy's feet line up with the wizard's. Check the wizard standing on ground, on a block and on a log, each zoomed in.
2. Depth order: grass behind actors, bushes behind terrain, fronds in front but off the play area.
3. Nothing floating, no seams between tiles, and no clipped or cropped art: every leaf, bush and prop is drawn whole inside its canvas. `tests/tooling/artBounds.test.ts` fails if a generated sprite touches an edge it should not; give new generators enough padding and list any edge that is meant to leave the screen.
4. Pits fade to black with nothing poking above the ground.
5. No style mismatch between any two assets.
6. The hero and every enemy readable against the background.
7. Running and run-attack look fluid; jumps reach the platforms the level expects.

Then run the full check. Delete scratch scripts before handing off.
