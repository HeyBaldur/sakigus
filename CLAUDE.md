# Never surpass Elsor: working rules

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
- Feet stand where the green strip starts: `GROUND_INSET = 18` below the tile top (`levelDecor.ts`), hero `FEET_DROP = 16` (`Hero.ts`). Props use this line; enemies, the checkpoint stone and the goal gate stand on `ACTOR_FEET` (below).
- Enemies walk on exactly the same line as the wizard's feet, in front of the grass: `ACTOR_FEET = 27` below the tile top (`levelDecor.ts`), applied to every enemy body. Check it side by side with the wizard in a screenshot.
- Rune, spent and cracked blocks are full squares without grass. On a block the hero's boots rest exactly on its top edge (`BLOCK_FEET_DROP = -13` in `Hero.ts`), never sunk in.
- Thin platforms are mossy logs with rounded end caps. His boots rest on the top edge of the wood, just below the grass (`LOG_FEET_DROP = 8`). They are one-way: the wizard jumps up through them from below and lands on top, as in classic layered platformers. Rune and cracked blocks stay solid so they can be hit from below.
- Nothing floats: plants only on tops with solid neighbours on both sides, vines hang from a visible underside, fronds hang from above the screen.
- Pits fade from transparent at the lower side's ground line into solid black. No black rectangles above the ground.

## How the game must feel

- Controls: arrows move, Up jumps, holding Down in the air falls faster (`fastFallGravity` 7600, `fastFallMaxSpeed` 1600 in `movementTuning.values.ts`; Arcade `tileBias` 56 so the fast fall never passes through a log); landing from a fast fall throws a dust burst along the ground to both sides, behind the wizard, with no camera shake, Shift plus arrow runs, Z shoots, Space pauses and resumes (Esc and P also work). Only Z shoots. A round glossy pause button sits in the bottom right corner of the level screen.
- Enemies: Mossgrub patrols briskly (speed 135) and Thornback wanders, curls up and rolls at the wizard (charge speed 580). The old slimes are gone; never bring them back.
- Jump: about 2.6 tiles walking and 3 running, proportional to the wizard (`movementTuning.values.ts`: jumpVelocity 929, runJumpBonus 70, riseGravity 2600, fallGravity 4200; stomp bounce 700, held 960). The owner approved this height; do not raise it. The jump envelope validator uses the same tuning.
- Levels reward climbing: upper routes of logs, block stairs and rune blocks with gems sit above the ground route. Every step is at most 2 tiles above the last, pits are at most 2 tiles wide, and any block the wizard should hit has 2 empty tiles under it. Every log carries a reward: gems (or the relic) in the row directly above it, over the log itself, so walking along it collects them. Never an empty log and never gems floating two rows up or off to the side (`validateLevel` reports any log without a reward right above it). Each level has a sheet in `docs/levels/`.
- No soft-locks: from every spot the wizard can reach, he must still be able to reach the goal. Never build a well between walls taller than 2 tiles. `validateLevel` checks this (walls between jump ends block the jump; logs do not) and `tests/levels` fails on any trapped spot.
- Physics runs once per render frame (`fixedStep: false`, `fps.min 30`) so motion stays smooth on 144 Hz screens.
- Hero sprites come from the green-screen video via `tools/vendor/heroVideo.ts`. Run speed drives the run animation's time scale.
- Attacking while walking or running keeps the legs running (`runLegs` sheet plus the cropped attack top). The bolt spawns at the staff tip on the swing's forward frame.
- Enemies from video (Mossgrub, Thornback) are sliced by the same pipeline with a stricter chroma key (`key` in `CREATURE_VIDEOS`, `importPacks.ts`) so green moss is not keyed out, plus a brightness lift and a soft glow so they read against the dark forest. Thornback uses the charge behaviour: it curls up and rolls at the wizard.
- Bolts fly straight with small hops along the ground and die on walls and enemies.
- Goal: a mossy castle gate (`renderGate` in `items.ts`) on the actor feet line. However the wizard enters it, even jumping in from above, he lands on the ground in the doorway, hops for joy, sparks fly and the big "Sakigus!" headline (`overlay.celebration`) appears. The screen waits for any key or a click before moving on.
- Deaths: hit by an enemy or out of time, the wizard keeps his shape and simply fades out in a rising mist; in a pit he just keeps falling out of view. Then the respawn.
- Cracked bricks shatter into many chunks of varied size that spin and fall, with dust and grit. No screen shake or flash.
- Audio: one recorded background track (`public/assets/vendor/audio/forest.mp3`, also used on the title). Never add synthesized music or any second music layer. The track is built as a seamless loop by `tools/vendor/loopTrack.ts` (tail crossfaded into the head) and the player loops only its audible part. Music and effects play loud by default through a limiter.
- Every sound effect plays at the same perceived loudness as the gem pickup. `WebAudioPlayer` measures each cue offline (speaker-like weighting) and sets its gain to match; never hand-tune one cue quieter or louder.
- Power-ups fly to the wizard and are absorbed. Collected items and used blocks stay collected after a respawn; enemies respawn.
- Title screen: the wizard says "Help me conquer the Magic Forest of Sakigus!" (`title.speech`) in a cute speech bubble (`scenes/title/SpeechBubble.ts`): bowed dark green panel with a white rim and a tail to his hat, twinkling sparkles, a pop-in, letter-by-letter typing and a bobbing ▼ when done. It shrinks to fit narrow windows and only appears on the title.
- Font: Grenze Gotisch, self-hosted, for titles and the framed page. In-game HUD values, labels and buttons use Fredoka (self-hosted, rounded). No all-caps blackletter in the HUD.
- By default the page is only the game: the canvas fills the whole window with no black bands (Phaser `Scale.EXPAND`: the view stays 720 high and shows more of the forest to the sides on wider windows, never stretched; on windows narrower than 16:9 the camera zooms in so the 720-high view still fills the height; scenery pinned to the screen uses `viewFrame` and `onViewResize` in `ForestBackdrop.ts`), with the HUD, pause button and overlays, and no header, side panels or footer. The framed page described next opens with `?site` (the language selector lives there; otherwise the locale comes from the browser).
- The framed page around the canvas fills exactly the viewport (`h-dvh`, no page scroll, no blank bands) and is built with Tailwind (theme and utilities in `styles/app.css`). Style: angular carved rune frames with chamfered corners, never rounded corners or pills; gold metallic plaques; one small diamond per panel heading, no corner studs. Header with the gem emblem, world tags and a custom rune dropdown for the language. Beside the game (from 1280 px): Quest with the journey path, Controls (diamond D-pad plus Shift, Z and Space keys) and a scrolling Chronicle with the placeholder lore. Below 1280 px the controls bar and the Chronicle sit under the game.
- The in-game HUD, pause button and overlay buttons are cute and game-like: chunky round glossy bubbles with cream rims (rose heart, teal gem, gold relic, moss hourglass) beside dark green pill bars with white Fredoka numbers; buttons are glossy green pills with a 3D bottom edge. Values bump when they change, the heart beats, the gem shines, low time turns ember. Colors stay in the forest palette.
- UI effects must not cost game fps. Never put `clip-path`, `filter`, `backdrop-filter` or animations on an element that contains the canvas; the game frame is drawn by sibling layers behind it plus corner caps. Animate only `transform` and `opacity`. Respect reduced motion.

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
