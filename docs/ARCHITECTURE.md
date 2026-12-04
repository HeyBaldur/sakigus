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

Phaser owns the canvas and everything that runs at 60 fps: levels, physics, enemies, bosses, parallax, particles and the in-level HUD. React owns everything outside the loop: menus, building map, pause, settings, control remapping, game over, credits and language selection.

Rules:

- React never touches Phaser objects. React code in `src/presentation/react` may not import `phaser` or any scene (lint rule). It only receives a `GameFactory` and talks through the bridge.
- Phaser never imports React. Code in `src/presentation/phaser` may not import `react`, `react-dom` or `presentation/react` (lint rule).
- No per-frame state goes through React. React only receives discrete events.

### The game bridge

`src/presentation/bridge/GameBridge.ts` is the single communication module. It holds two typed event buses:

| Bus      | Direction      | Events                                                                   |
| -------- | -------------- | ------------------------------------------------------------------------ |
| `toUi`   | Phaser → React | `sceneReady`, `pauseRequested`, `levelCompleted`, `lifeLost`, `gameOver` |
| `toGame` | React → Phaser | `localeChanged`, `pauseGame`, `resumeGame`                               |

Event names and payloads are TypeScript interfaces, so emitting an unknown event or a wrong payload does not compile. `TypedEventBus` returns an unsubscribe function from every `on`, and scenes unsubscribe on shutdown.

### Game lifecycle

`PhaserGameHost` creates the game in a `useEffect` and destroys it in the effect cleanup. In development, React StrictMode mounts, unmounts and mounts again; the cleanup destroys the first instance so only one game and one canvas exist. The end-to-end smoke test asserts exactly one canvas.

Scenes receive their dependencies (bridge, translator factory, initial locale) through their constructor. `createGame` is the composition root for Phaser; `src/main.tsx` is the composition root for the app.

## Data-driven entities

Enemies, items, bosses and level objects are described in level data by `type` plus parameters. Each type maps to one module registered in a registry keyed by type, so adding an enemy means adding a module and a registry entry, never editing a `switch` in existing code. Enemy behavior is a state machine in `domain` with tests; Phaser game objects only render it and feed it physics results. This arrives in Phase 1.

## Input

Gameplay reads **actions** (`moveLeft`, `moveRight`, `jump`, `run`, `attack`, `down`, `up`, `pause`), never keys. An `InputSource` port in `application` exposes the state of each action for the current frame; infrastructure adapters implement it for keyboard and gamepad, and a touch adapter can be added later without touching gameplay. Bindings are data stored in settings, so remapping is a settings change. This arrives in Phase 1.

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

- Logical resolution 1280 × 720 with `Scale.FIT` and centered letterboxing ([ADR 0005](adr/0005-logical-resolution.md)).
- 64 px tiles; the view shows 20 × 11.25 tiles.
- WebGL renderer with Phaser 4 lighting and filters for depth and atmosphere, as defined in the [art bible](ART_BIBLE.md).

## Assets pipeline

`npm run assets` runs `tools/assets/generate.ts` with Node's built-in TypeScript support. It reads source data in `content/art/` and writes generated files:

| Output                                     | Purpose                                                        |
| ------------------------------------------ | -------------------------------------------------------------- |
| `src/presentation/react/styles/tokens.css` | CSS custom properties for every palette, used by React screens |
| `public/assets/generated/palettes/*.svg`   | Palette swatches for review                                    |
| `public/favicon.svg`                       | App icon                                                       |

Generated files are committed so the game builds without running the pipeline. Generation is deterministic (seeded random), and a test fails if the committed files differ from what the generators produce. Characters, props and backgrounds join this pipeline from Phase 1.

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
    phaser/         game factory and scenes
    react/          app shell, components, i18n context, styles
  main.tsx          composition root
tests/              architecture, tooling and content tests
tools/              asset pipeline and custom lint rules
```
