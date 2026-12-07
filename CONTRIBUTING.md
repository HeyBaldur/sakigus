# Contributing to Never surpass Elsor

Thanks for helping build the tower. This guide covers the ground rules, the workflow and how to create a level.

## Ground rules

1. **Original work only.** This is a classic side-scrolling platformer in genre and mechanics only. Do not use names, characters, sprites, music, sound effects, fonts or level layouts from any existing game or franchise, and do not recreate an existing level. Characters and companies are fictional; never target or parody a real person or company.
2. **English everywhere.** Code, identifiers, file names, level data keys, tests, commit messages, issues and docs are in English. Other languages only appear in `content/locales/<locale>.json`.
3. **No comments in code.** Make the code explain itself with names, small functions and tests. Put the why in `docs/` or in an ADR. The `local/no-comments` lint rule enforces this; only tooling directives such as `eslint-disable-next-line` or `@ts-expect-error` are allowed, and they must be essential.
4. **Clean architecture.** Dependencies point inwards: `presentation` → `infrastructure` → `application` → `domain`. `domain` and `application` never import Phaser, React or browser APIs. Lint and `tests/architecture` enforce it. See [ARCHITECTURE.md](docs/ARCHITECTURE.md).
5. **Extend, do not modify.** New enemies, items and bosses are new data types and new modules registered by type, never a new branch in an existing `switch`.
6. **No secrets, no telemetry, no network calls.** The game needs no keys. If you think something needs one, open an issue first.
7. **Assets are created for this project** and licensed under CC BY-SA 4.0. Fonts are the only exception, and only under the SIL Open Font License, listed in [ASSETS_LICENSE.md](ASSETS_LICENSE.md).

## Workflow

1. Fork and create a branch from `main`, for example `feat/conveyor-belts` or `fix/coyote-time`.
2. Install with `npm install`, run `npm run dev`, and play what you change.
3. Run `npm run check` and `npm run e2e` before opening a pull request.
4. Write commits with [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `level:` scopes are welcome, such as `feat(enemies): add mail cart runner`.
5. Add an entry under `Unreleased` in [CHANGELOG.md](CHANGELOG.md).
6. Open a pull request and fill in the template.

Versions follow [Semantic Versioning](https://semver.org/).

## Adding text

Every user facing string lives in `content/locales/en.json` and `content/locales/es.json` under the same key. TypeScript fails the build if a key is missing from a locale, and a test checks that no translation is empty.

## Creating a level

Levels are data, not code. You do not need to touch the engine to make one.

1. Read the [level design guide](docs/LEVEL_DESIGN.md): grid, layers, entity types and the teach, develop, combine rule.
2. Open the [Tiled](https://www.mapeditor.org/) editor and create a map with the tile size, layers and object properties the guide lists, or copy an existing level from `content/levels/`.
3. Save it as JSON in `content/levels/` using the id as file name, for example `w1-l2.json`.
4. Write a short level sheet in `docs/levels/` with the same id: the mechanic it teaches, its pacing and where its secrets are.
5. Run `npm run validate:levels`. The validator checks that the level loads, has a start and an elevator, that the elevator is reachable with the current jump tuning, that nothing is placed inside solid tiles, and that every secret is reachable.
6. Play it with `npm run dev` and open a pull request with the `level-design` label.

The level schema and the full validator arrive in Phase 1. Until then, levels are only checked for valid JSON.
