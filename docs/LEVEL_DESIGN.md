# Level design guide

Levels are data, hand designed, and validated automatically. This guide is the base for Phase 1, where the level schema and the full validator are implemented; anything that changes then is updated here.

## 1. Principles

1. **One new mechanic per level at most.** Introduce it where failure is cheap, develop it, then combine it with earlier ones.
2. **Show before you test.** The first time something dangerous appears, the player can watch it safely.
3. **Rhythm.** Alternate tension and rest. A checkpoint follows the hardest section of the first half.
4. **Every level has a secret and an alternative route.** Secrets are hinted (a draft from a vent, a sticky note trail, a crack in a wall), never random.
5. **No blind jumps.** Every landing is visible before the player commits, using camera look-ahead or a hint.
6. **Original layouts only.** Never trace or recreate a level from another game.

## 2. Grid and coordinates

- Tiles are 64 × 64 px. The view shows 20 × 11.25 tiles.
- Jump reach follows the classic genre: a standing or walking jump clears 4 tiles of rise and a running jump about 4.4, with a quick, weighty arc. Design heights around this; anything 5 tiles up needs a step.
- Levels are usually 12 tiles tall and 150 to 300 tiles long; vertical levels are up to 120 tiles tall and 20 to 40 wide.
- The origin is the top left. The player spawns standing on the ground, never inside or overlapping a solid tile.

## 3. File format

Levels are JSON maps compatible with the [Tiled](https://www.mapeditor.org/) editor, stored in `content/levels/` and named by id: `w<world>-l<level>.json`, for example `w1-l1.json`. Community levels use `community-<slug>.json`.

### 3.1 Map properties

| Property            | Type   | Example           | Meaning                                          |
| ------------------- | ------ | ----------------- | ------------------------------------------------ |
| `levelId`           | string | `w1-l1`           | Matches the file name                            |
| `world`             | int    | `1`               | Selects palette, background and music            |
| `timeLimitMinutes`  | int    | `480`             | In-game minutes on the workday clock             |
| `forcedScrollSpeed` | float  | `0`               | Pixels per second; `0` disables forced scrolling |
| `nameKey`           | string | `level.w1l1.name` | Translation key for the level name               |

### 3.2 Layers

| Layer      | Type         | Content                                                                     |
| ---------- | ------------ | --------------------------------------------------------------------------- |
| `terrain`  | Tile layer   | Solid ground, walls and one-way platforms                                   |
| `decor`    | Tile layer   | Non-colliding play-layer decoration                                         |
| `hazards`  | Tile layer   | Tiles that hurt                                                             |
| `entities` | Object layer | Player start, enemies, items, blocks, checkpoint, elevator, vents, triggers |
| `secrets`  | Object layer | Rectangles that mark secret areas, each with an `id`                        |

Parallax backgrounds are not part of the level file; they come from the world.

### 3.3 Entities

Every object in `entities` has a `type` and only the properties that type defines. Unknown types or properties fail validation, so the engine and the data never drift apart.

| `type`           | Required properties                                                     | Optional properties                                                              |
| ---------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `playerStart`    | none                                                                    | `facing`: `left` or `right`                                                      |
| `elevator`       | none                                                                    | none                                                                             |
| `checkpoint`     | none                                                                    | none                                                                             |
| `stickyNote`     | none                                                                    | none                                                                             |
| `stockOption`    | none                                                                    | none                                                                             |
| `vendingMachine` | `contents`: `stickyNote`, `coffee`, `stapler`, `promotionDay`, `dayOff` | `hidden`: bool                                                                   |
| `coffeeMachine`  | `hits`: int                                                             | none                                                                             |
| `filingCabinet`  | none                                                                    | `contents`                                                                       |
| `vent`           | `targetId`: string                                                      | `direction`: `down` or `right`                                                   |
| `enemy`          | `enemyType`: string                                                     | Parameters defined by that enemy type, such as `patrolDistance` or `chargeSpeed` |
| `boss`           | `bossType`: string                                                      | Parameters defined by that boss                                                  |

The entity type list grows by adding types to the registry; existing types are not modified to support new ones.

## 4. Validation

`npm run validate:levels` runs in CI. A level fails if:

- The JSON is invalid or does not match the schema.
- It has no `playerStart`, more than one, or no `elevator`.
- The elevator is not reachable from the start using the current jump tuning. The validator simulates the player's reachable positions with the same tuning values as the game.
- An enemy, item or block overlaps a solid tile.
- A secret area or `stockOption` cannot be reached.
- A `vent` points to a target that does not exist.
- A translation key it references does not exist in every locale.

Until Phase 1, only valid JSON is checked.

## 5. Level sheets

Each level has a short sheet in `docs/levels/` with the mechanic it teaches, its pacing, its secrets and its routes. See [`docs/levels/README.md`](levels/README.md) for the template.

## 6. Review checklist

- [ ] Introduces at most one new mechanic.
- [ ] The new mechanic appears first in a safe spot.
- [ ] Has a checkpoint after the hardest part of the first half.
- [ ] Has at least one hinted secret and one alternative route.
- [ ] No blind jumps or unavoidable damage.
- [ ] Danger is readable without color.
- [ ] Validator green and the level sheet is written.
- [ ] Played start to end at least three times, including once with only keyboard and once with a gamepad.
