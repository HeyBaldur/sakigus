# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Project foundations: Vite, React 19, Phaser 4 and strict TypeScript.
- Clean architecture layers (`domain`, `application`, `infrastructure`, `presentation`) with lint rules and a test that enforce the dependency rule.
- Typed event bridge between React and Phaser.
- Versioned and validated `GameProgress` with an in-memory `SaveGameRepository`.
- English and Spanish translations with key parity checks.
- Title backdrop: a night street in front of the tower with five baked parallax layers, neon signs, street lamps, glow halos and floating light motes, generated as SVG by `npm run assets`.
- Reproducible asset pipeline (`npm run assets`) for design tokens, palettes and favicon.
- Lint rule that rejects comments in source code.
- Vitest unit and component tests, Playwright smoke test.
- GitHub Actions CI with lint, typecheck, tests, level validation, build, end-to-end test, secret scanning and GitHub Pages deployment.
- Game design document, architecture guide, art bible, level design guide and ADRs.
