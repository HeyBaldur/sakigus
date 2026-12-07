# Architecture

This document explains how the code is organized and why. Decisions with trade-offs are recorded as ADRs in [`docs/adr/`](adr/).

## Stack

| Concern                  | Choice                                                              | Version policy                                                                                       |
| ------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Game engine              | Phaser 4, WebGL renderer, Arcade Physics                            | Exact version pinned in `package.json`                                                               |
| UI shell                 | React 19                                                            | Pinned                                                                                               |
| Language                 | TypeScript, strict mode with no implicit `any`                      | Pinned to the newest version `typescript-eslint` supports ([ADR 0006](adr/0006-pin-typescript-6.md)) |
| Bundler                  | Vite                                                                | Pinned                                                                                               |
| Unit and component tests | Vitest, Testing Library, jsdom                                      | Pinned                                                                                               |
| End-to-end tests         | Playwright (Chromium)                                               | Pinned                                                                                               |
| Lint and format          | ESLint with `typescript-eslint` strict type-checked rules, Prettier | Pinned                                                                                               |

Dependencies are installed with exact versions. Every new runtime dependency needs a reason in the pull request.

## Layers

The code follows Clean Architecture. Dependencies always point inwards.

```
presentation  ->  infrastructure  ->  application  ->  domain
(Phaser scenes,    (adapters: Phaser,  (use cases and    (entities and rules,
 React UI)          Web Audio, memory)  ports)            pure TypeScript)
```

| Layer          | Folder               | Contains                                                                                                                      | May import               |
| -------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Domain         | `src/domain`         | Game rules: progress, settings, scoring, lives, enemy state machines, level model                                             | Nothing outside `domain` |
| Application    | `src/application`    | Use cases such as `loadOrStartProgress`, and ports such as `SaveGameRepository`, `Translator`, `AudioPlayer`, `InputSource`   | `domain`                 |
| Infrastructure | `src/infrastructure` | Adapters that implement ports: in-memory save repository, dictionary translator, Web Audio player, keyboard and gamepad input | `domain`, `application`  |
| Presentation   | `src/presentation`   | Phaser scenes and game objects, React components, the event bridge, art helpers                                               | Everything above         |

Content that is not code (levels, translations, palettes) lives in `content/` and is loaded by the layer that needs it.

### Enforcement

The dependency rule is checked twice, so a mistake fails CI:

1. **ESLint** (`eslint.config.js`): `no-restricted-imports` blocks outer layers and frameworks per folder, and `no-restricted-globals` blocks browser APIs such as `window`, `document`, `localStorage` and `fetch` in `domain` and `application`.
2. **Architecture test** (`tests/architecture/layerDependencies.test.ts`): parses every import in `src`, fails if a layer imports an outer one, and fails if `domain` or `application` import Phaser, React or touch browser globals.

## React and Phaser

Phaser owns the canvas and everything that runs every frame: the title, levels, physics, enemies, parallax and particles. React owns everything drawn over or around the canvas: the HUD, the pause button, overlays (pause, life lost, level clear, game over), the language selector and the optional framed page (`?site`).

Rules:

- React never touches Phaser objects. React code in `src/presentation/react` may not import `phaser` or any scene (lint rule). It only receives a `GameFactory` and talks through the bridge.
- Phaser never imports React. Code in `src/presentation/phaser` may not import `react`, `react-dom` or `presentation/react` (lint rule).
- No per-frame state goes through React. The level publishes a `HudSnapshot` only when one of its values changes.

### The game bridge

`src/presentation/bridge/GameBridge.ts` is the single communication module. It holds two typed event buses:

| Bus      | Direction      | Events                                                                                                                   |
| -------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `toUi`   | Phaser → React | `sceneReady`, `screenChanged`, `hudUpdated`, `pauseRequested`, `levelCompleted`, `continueReady`, `lifeLost`, `gameOver` |
| `toGame` | React → Phaser | `localeChanged`, `pauseGame`, `resumeGame`                                                                               |

Event names and payloads are TypeScript interfaces, so emitting an unknown event or a wrong payload does not compile. `TypedEventBus` returns an unsubscribe function from every `on`, and scenes unsubscribe on shutdown.

### Game lifecycle

`PhaserGameHost` creates the game in a `useEffect` and destroys it in the effect cleanup. In development, React StrictMode mounts, unmounts and mounts again; the cleanup destroys the first instance so only one game and one canvas exist. The end-to-end smoke test asserts exactly one canvas.

Scenes receive their dependencies (bridge, translator factory, initial locale) through their constructor. `createGame` is the composition root for Phaser; `src/main.tsx` is the composition root for the app.

## Data-driven entities

Enemies, items and level objects are described in level data by `type` plus parameters. Enemy behaviour is a strategy: `PatrolBehavior` and `ChargeBehavior` implement the `EnemyBehavior` interface in `domain/enemies` and are pure state machines with tests. `EnemyBehaviorRegistry` maps a behaviour name to a factory, so adding an enemy means adding a behaviour module, a registry entry and an archetype in `EnemyActor.ts`, never editing a `switch`. `EnemyActor` only renders the behaviour and feeds it physics results.

## Input

Gameplay reads **actions** (`moveLeft`, `moveRight`, `jump`, `run`, `attack`, `down`, `up`, `pause`), never keys. The `InputSource` port in `application` returns an `ActionSnapshot` (held, pressed, released) per poll. `KeyboardInputSource` and `GamepadInputSource` implement it, `CompositeInputSource` merges them, and `ScriptedInputSource` drives the end-to-end level run. Bindings are data in `domain/input/InputBindings.ts`.

The level polls input once per render frame and steps the simulation from Arcade's `WORLD_STEP`. `inputEdges.ts` keeps a press that happens between two physics steps until a step consumes it, so a quick tap is never lost.

## Internationalization

- Every user facing string is a key in `content/locales/en.json` and `content/locales/es.json`.
- `TranslationKey` is derived from the English file, and each dictionary is typed as `Record<TranslationKey, string>`, so a missing translation fails typecheck. A test also rejects empty strings.
- React uses `useI18n()`. Phaser scenes receive a translator factory and update their text when the `localeChanged` command arrives.
- The game title is a proper noun and is not translated.

## Save games

Accounts and persistent saves are out of scope for now ([ADR 0008](adr/0008-in-memory-save-port.md)). What exists:

- `GameProgress` (`src/domain/progress/GameProgress.ts`): world and level, lives, score, found secrets and settings. It is plain serializable data with a `schemaVersion`.
- `validateGameProgress` checks any unknown value and returns a typed result; `deserializeGameProgress` wraps JSON parsing.
- `SaveGameRepository` port (`load`, `save`, `clear`), asynchronous so a remote implementation fits later.
- `InMemorySaveGameRepository` stores a serialized snapshot for the session, so every save already goes through serialization and validation.

There is no `localStorage`, network call or authentication for progress. A future account system adds a new repository implementation and changes nothing else.

## Rendering and display

- Logical height 720 px with Phaser `Scale.EXPAND`: the canvas fills the whole window without stretching. Wider windows show more of the level to the sides; on windows narrower than 16:9 the camera zooms so the 720 px tall view still fills the height ([ADR 0005](adr/0005-logical-resolution.md) records the base resolution).
- Anything pinned to the screen (backdrop layers, vignette) is placed with `viewFrame` and kept in place on resize with `onViewResize` (`scenes/forest/ForestBackdrop.ts`).
- 64 px tiles; the view is 11.25 tiles tall.
- Physics runs once per render frame (`fixedStep: false`) so motion stays smooth on high refresh screens.

## The level scene

`LevelScene` is the conductor of a level. It owns the run state (`RunState`, an immutable value updated by pure functions in `domain/run`) and decides what happens on each contact, and it delegates every other job to a focused collaborator:

| Module          | Responsibility                                                                  |
| --------------- | ------------------------------------------------------------------------------- |
| `Hero`          | The wizard: drives `PlayerMotor` from the domain, animations, death and joy hop |
| `EnemyActor`    | One enemy: sprite, glow and clips around a domain `EnemyBehavior`               |
| `buildTerrain`  | Builds the tile layer and makes log tiles one-way                               |
| `levelDecor`    | Bushes, plants, vines, fronds and pit shading; also the shared `DEPTH` order    |
| `TouchTriggers` | Areas that fire once when the hero touches them (gems, relic, checkpoint, gate) |
| `HomingPickups` | Power-ups that rise from a block and fly to the hero                            |
| `SparkBolts`    | The hero's bolts: firing, hops along the ground, hits and expiry                |
| `LevelEffects`  | Every particle and juice effect (dust, sparkles, rubble, mist, floating scores) |
| `levelGrid`     | Tile and progress keys, cell centre and floor positions                         |
| `inputEdges`    | Keeps press edges between render frames and physics steps                       |

Collaborators get what they need through their constructor (the scene, `LevelEffects`) and report back through callbacks, so none of them knows about the run state, audio or the bridge.

## Design patterns

| Pattern                      | Where                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------- |
| Ports and adapters           | Ports in `application/ports`, adapters in `infrastructure`                                          |
| Composition root             | `src/main.tsx` wires the adapters; `createGame` builds the Phaser game and scenes                   |
| Dependency injection         | Scenes receive `SceneServices` in their constructor; level collaborators receive their dependencies |
| Strategy                     | `EnemyBehavior` implementations                                                                     |
| Registry and factory         | `EnemyBehaviorRegistry`, `ENEMY_ARCHETYPES`                                                         |
| Observer                     | `TypedEventBus` behind the `GameBridge`                                                             |
| Composite                    | `CompositeInputSource`                                                                              |
| Facade                       | `LevelEffects` hides particle and tween details behind intent-named methods                         |
| Repository                   | `LevelRepository`, `SaveGameRepository`                                                             |
| Immutable state and reducers | `RunState`, `PlayerMotor`: pure functions return a new state, so rules are tested without Phaser    |

## SOLID in practice

- **Single responsibility:** each module above has one job; the scene coordinates, collaborators act.
- **Open/closed:** new enemies, sound cues, locales and levels are added as data or new modules, without editing existing branches.
- **Liskov substitution:** any `InputSource`, `AudioPlayer` or repository can replace another; tests use fakes from `tests/support/fakeServices.ts`.
- **Interface segregation:** ports are small (`InputSource` has `poll` and `dispose`), and React only sees `GameFactory` and `GameBridge`.
- **Dependency inversion:** domain and application depend on nothing outward; presentation depends on ports, never on concrete adapters, except in the composition roots.

## Assets pipeline

There are two pipelines, both run with Node's built-in TypeScript support.

`npm run assets` runs `tools/assets/generate.ts`. It is deterministic (seeded random) and fast, and runs automatically before `npm run dev` and `npm run build`. It reads `content/art/palettes.json` and writes:

| Output                                     | Purpose                                                                      |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| `public/assets/generated/forest/*.svg`     | All scenery: backdrop layers, terrain, bushes, plants, blocks, gate, pickups |
| `public/assets/generated/palettes/*.svg`   | Palette swatches for review                                                  |
| `src/presentation/react/styles/tokens.css` | CSS custom properties for every palette                                      |
| `public/favicon.svg`                       | App icon                                                                     |

`public/assets/generated/` is not committed because it is rebuilt from code. `tests/tooling/artBounds.test.ts` renders the generators and fails if a sprite is clipped.

`npm run assets:vendor` runs `tools/vendor/importPacks.ts` (needs `ffmpeg`). It slices the hero and creature videos into sprite sheets and builds the looping music track from the source packs in the local `Assets/` folder, writing `public/assets/vendor/`. Neither `Assets/` nor `public/assets/vendor/` is committed: the source packs are large and their licences are tracked in `ASSETS_LICENSE.md`, so a fresh clone needs the packs to run this step.

## Testing strategy

| Level                        | Tool                    | Where                                                 |
| ---------------------------- | ----------------------- | ----------------------------------------------------- |
| Domain and application rules | Vitest                  | Next to the code, `*.test.ts`                         |
| Adapters                     | Vitest                  | Next to the code                                      |
| React components             | Vitest, Testing Library | Next to the code, `*.test.tsx`                        |
| Architecture rules           | Vitest                  | `tests/architecture`                                  |
| Tooling (lint rules, title)  | Vitest                  | `tests/tooling`                                       |
| Level content                | Vitest                  | `tests/levels`, also run as `npm run validate:levels` |
| Smoke, end to end            | Playwright              | `e2e/`                                                |

## Continuous integration and deployment

`.github/workflows/ci.yml` runs on every pull request and every push to `main`:

1. **quality**: install, lint, format check, typecheck, unit tests, level validation, build, and upload `dist`.
2. **e2e**: build and run the Playwright smoke test in Chromium.
3. **secrets**: scan the full git history with Gitleaks.
4. **deploy** (push to `main` only, after the three jobs pass): publish `dist` to GitHub Pages.

The build uses a relative base path, so it works from the Pages subpath without configuration.

## Code rules

- No comments in source code, enforced by the `local/no-comments` rule in `tools/eslint/noCommentsRule.js`. Allowed directives: `eslint-disable*`, `@ts-expect-error`, `prettier-ignore`, `@vite-ignore` and triple slash references ([ADR 0004](adr/0004-no-comments-in-code.md)).
- Everything in English except locale files.
- SOLID: one responsibility per module, extension by new types, dependencies injected against interfaces, small interfaces.
- No secrets anywhere; `.env*` is ignored and CI scans for leaks.

## Folder map

```
content/            levels, locales and art source data (CC BY-SA 4.0)
docs/               GDD, architecture, art bible, level design, ADRs, level sheets
e2e/                Playwright tests
public/             static files copied as is, including generated assets
src/
  domain/           pure game rules
  application/      use cases and ports
  infrastructure/   adapters implementing ports
  presentation/
    art/            palette access for rendering
    bridge/         typed React <-> Phaser events
    phaser/         game factory, scenes and level collaborators
    react/          app shell, components, i18n context, styles
  main.tsx          composition root
tests/              architecture, tooling and content tests
tools/              asset generators, vendor import, level builder and custom lint rules
```
