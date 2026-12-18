<div align="center">

# Never surpass Elsor

**A hand-drawn 2D platformer through the Magic Forest of Sakigus.**

Guide a young wizard through mossy ruins and glowing woods, stomp forest creatures, break rune blocks and climb hidden routes to the castle gate.

![Phaser 4](https://img.shields.io/badge/Phaser-4-8A2BE2)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Vite](https://img.shields.io/badge/Vite-build-646CFF)
![Status: World 1-1 playable](https://img.shields.io/badge/status-world%201--1%20playable-4E9D27)
![Code: MIT](https://img.shields.io/badge/code-MIT-blue)

<img src="docs/media/title.jpg" alt="Title screen: the wizard stands in the misty forest and asks for help in a speech bubble" width="100%">

</div>

## Contents

- [The game](#the-game)
- [How to play](#how-to-play)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project status](#project-status)
- [Tech stack and architecture](#tech-stack-and-architecture)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## The game

<img src="docs/media/level-1-1.jpg" alt="Level 1-1, Mossgate Hollow: the wizard on mossy castle stone, with rune blocks, logs and gems above" width="100%">

Elsor was the greatest of the forest wardens, and the proudest. He sealed the living gem at the heart of the forest behind a castle gate and swore that no apprentice would ever surpass him. You are that apprentice.

- **A living, mysterious forest.** Dense layered foliage under a teal haze, glowing spores, soft moonlight and deep parallax, all generated as vector art from code.
- **Tight, readable controls.** Variable jump height, asymmetric gravity, running jumps, a fast fall with a dust burst on landing, and one-way log platforms you jump up through.
- **Creatures with their own behaviour.** Mossgrubs patrol briskly; Thornbacks wander, curl into a ball and roll at you.
- **Power-ups that fly to you.** A grow potion makes the wizard big enough to shatter cracked bricks, and a violet orb lets him cast bouncing spark bolts.
- **Levels that reward climbing.** Upper routes of logs, block stairs and rune blocks carry gems and a hidden relic. A level validator guarantees every jump is reachable and no spot can trap you.
- **A cute, animated HUD.** Glossy bubbles for lives, gems, score and time that bump, beat and shine, drawn by React over the canvas.
- **Fills any screen.** The game fills the whole window without stretching; wider screens simply show more of the forest.
- **English and Spanish**, keyboard and gamepad.

## How to play

| Action              | Keyboard              | Gamepad              |
| ------------------- | --------------------- | -------------------- |
| Move                | Left and right arrows | D-pad left and right |
| Jump (hold to rise) | Up arrow              | A / Cross            |
| Run                 | Shift plus an arrow   | X / Square           |
| Cast a spark bolt   | Z                     | B / Circle           |
| Fall faster         | Down arrow in the air | D-pad down           |
| Pause and resume    | Space, Esc or P       | Start                |

Stomp creatures from above, hit rune blocks from below, collect 100 gems for an extra life and reach the castle gate before the hourglass runs out. Checkpoint stones keep your progress, and collected items stay collected after a respawn.

## Getting started

Requirements: [Node.js](https://nodejs.org/) 22.18 or newer (see `.nvmrc`) and npm. Slicing the character and music packs also needs [ffmpeg](https://ffmpeg.org/) on your `PATH`.

```bash
git clone https://github.com/HeyBaldur/sakigus.git
cd sakigus
npm install
npm run assets:vendor
npm run dev
```

Then open <http://localhost:3000>. Add `?site` to the URL to see the framed page with the quest panel, controls guide and chronicle around the game.

### Asset packs

The scenery, terrain, blocks, gate and pickups are generated from code by `npm run assets`, which runs automatically before `dev` and `build`.

The wizard, the creatures and the music come from third-party source packs. They are **not** included in this repository. Place them in a local `Assets/` folder at the project root and run `npm run assets:vendor` to slice them into sprite sheets and the looping music track under `public/assets/vendor/`. Both folders are ignored by git.

## Scripts

| Script                    | What it does                                                           |
| ------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`             | Generates the scenery and starts the dev server on port 3000           |
| `npm run build`           | Generates the scenery, typechecks and builds into `dist/`              |
| `npm run preview`         | Serves the production build                                            |
| `npm run check`           | Lint, format check, typecheck, unit tests and build                    |
| `npm test`                | Unit, component, architecture, level and art tests (Vitest)            |
| `npm run e2e`             | Plays through level 1-1 end to end in Chromium (Playwright)            |
| `npm run validate:levels` | Checks every level: reachable jumps, rewards on logs, no trapped spots |
| `npm run levels`          | Builds level JSON from the text sources in `content/levels/source/`    |
| `npm run assets`          | Regenerates the forest art, palettes, design tokens and favicon        |
| `npm run assets:vendor`   | Slices the character videos and music from `Assets/` (needs ffmpeg)    |

## Project status

| Milestone                                                              | Status   |
| ---------------------------------------------------------------------- | -------- |
| Foundations: tooling, CI, architecture, docs                           | Done     |
| World 1-1, Mossgate Hollow: hero, two creatures, power-ups, HUD, audio | Playable |
| Worlds 1-2 to 1-4 and the forest guardian                              | Planned  |
| Menus, settings and control remapping                                  | Planned  |
| More worlds, polish and 1.0                                            | Planned  |

## Tech stack and architecture

| Concern       | Choice                                                          |
| ------------- | --------------------------------------------------------------- |
| Game engine   | Phaser 4 (WebGL, Arcade physics)                                |
| UI over game  | React 19 with Tailwind CSS                                      |
| Language      | TypeScript in strict mode                                       |
| Build         | Vite                                                            |
| Tests         | Vitest and Testing Library, Playwright for end to end           |
| Quality gates | ESLint (strict type-checked), Prettier, custom no-comments rule |

The code follows **Clean Architecture** with four layers whose boundaries are enforced by lint rules and an architecture test:

```
presentation  ->  infrastructure  ->  application  ->  domain
Phaser, React     Web Audio, input,   use cases and     pure game rules
and the bridge    levels, i18n        ports             with no framework
```

- Game rules (movement, scoring, lives, enemy behaviour, level validation) are pure TypeScript in `src/domain` and fully unit tested.
- Phaser renders the world; React draws the HUD and overlays. They talk only through a typed event bridge.
- Enemy behaviours are strategies in a registry, input goes through ports with keyboard, gamepad and scripted adapters, and every dependency is injected from a composition root.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the layers, the level scene's collaborators, the design patterns in use and how SOLID is applied.

## Project structure

```
content/      levels, translations and palettes
docs/         architecture, art bible, level design, decision records, level sheets
e2e/          Playwright tests
public/       static files; generated and vendor art land in public/assets/
src/
  domain/          pure game rules
  application/     use cases and ports
  infrastructure/  adapters: audio, input, levels, i18n, persistence
  presentation/    Phaser scenes, React UI and the event bridge
tests/        architecture, level, art and tooling tests
tools/        art generators, vendor import, level builder, lint rules
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Art bible](docs/ART_BIBLE.md)
- [Level design guide](docs/LEVEL_DESIGN.md) and [level sheets](docs/levels/)
- [Game design document](docs/GDD.md)
- [Architecture decision records](docs/adr/)
- [Community on Normals.me](https://normals.me/invite/Pd950IJJUbxeXoGClZ6ZAk7WcfHSyqZU)

## Contributing

Contributions are welcome, including new levels. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md) first, and report vulnerabilities as described in [SECURITY.md](SECURITY.md). Run `npm run check` and `npm run e2e` before opening a pull request.

## License

- **Code:** [MIT](LICENSE).
- **Generated art, levels and translations** in this repository: [CC BY-SA 4.0](ASSETS_LICENSE.md).
- **Fonts:** Grenze Gotisch and Fredoka, both under the SIL Open Font License 1.1.
- **Third-party asset packs** (characters and music) are not part of this repository and keep their own licenses.

All characters and places in this game are fictional.
