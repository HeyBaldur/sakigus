# Never surpass Elsor

> An open source classic side-scrolling platformer set in a fictional office tower. Start as the intern in the basement, stomp your way past coworkers, beat the boss of every floor and ride the elevator all the way to the top.

![Status: Phase 0, foundations](https://img.shields.io/badge/status-phase%200%20foundations-orange)
![License: MIT](https://img.shields.io/badge/code-MIT-blue)
![Assets: CC BY-SA 4.0](https://img.shields.io/badge/assets-CC%20BY--SA%204.0-lightgrey)

## The game

- **5 worlds, 20 levels.** Each world is a floor of the tower: the basement mailroom, the open space, the server room, the sales floor and the executive suite with its rooftop.
- **Coworkers as enemies** with readable behaviors, and **a boss on every floor** with its own multi phase pattern.
- **Promotions as progression.** Intern, Junior, Senior, Manager, Director.
- **Tight controls.** Variable jump height, coyote time, jump buffering and asymmetric gravity, all tuned in one file.
- **2D gameplay with a 3D feel.** Deep parallax, lighting and volumetric, squash and stretch animation.
- **English and Spanish**, remappable keyboard and gamepad controls, reduced shake and flash options.

The full design lives in the [Game Design Document](docs/GDD.md).

## How to play

| Action                 | Keyboard            | Gamepad             |
| ---------------------- | ------------------- | ------------------- |
| Move                   | Arrow keys or A / D | Left stick or D-pad |
| Jump (hold for higher) | Space, Z or W       | A / Cross           |
| Run and use power-up   | Shift or X          | X / Square          |
| Enter vents and lifts  | Down arrow or S     | D-pad down          |
| Pause                  | Esc or P            | Start               |

Controls are remappable from the settings screen (Phase 2).

## Project status

The project is delivered in phases. See the [roadmap in the GDD](docs/GDD.md#13-roadmap).

| Phase  | Scope                                        | Status      |
| ------ | -------------------------------------------- | ----------- |
| 0      | Foundations: tooling, CI, docs, empty scene  | In review   |
| 1      | Vertical slice: level 1-1 at release quality | Not started |
| 2      | World 1 complete, menus and building map     | Not started |
| 3 to 6 | Worlds 2 to 5                                | Not started |
| 7      | Polish and 1.0                               | Not started |

## Running locally

Requirements: Node.js 22.18 or newer and npm.

```bash
npm install
npm run dev
```

Then open the URL Vite prints.

| Script                    | What it does                                                                     |
| ------------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`             | Development server with hot reload                                               |
| `npm run build`           | Typecheck and production build into `dist/`                                      |
| `npm run preview`         | Serve the production build                                                       |
| `npm run check`           | Lint, format check, typecheck, unit tests and build                              |
| `npm test`                | Unit, component and architecture tests (Vitest)                                  |
| `npm run e2e`             | End-to-end smoke test (Playwright, needs `npx playwright install chromium` once) |
| `npm run validate:levels` | Validate every level in `content/levels/`                                        |
| `npm run assets`          | Regenerate design tokens, palettes and other generated art                       |

## Documentation

- [Game Design Document](docs/GDD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Art bible](docs/ART_BIBLE.md)
- [Level design guide](docs/LEVEL_DESIGN.md)
- [Architecture decision records](docs/adr/)

## Contributing

Contributions are welcome, including new levels. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md) first. Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

- Code: [MIT](LICENSE).
- Art, audio, levels and translations: [CC BY-SA 4.0](ASSETS_LICENSE.md).

All characters and companies in this game are fictional. Any resemblance to real people or organizations is coincidental.
