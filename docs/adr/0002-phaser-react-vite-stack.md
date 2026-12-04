# 0002. Phaser 4, React and Vite, without cloning the official template

- Status: Accepted
- Date: 2026-12-04

## Context

The game needs a WebGL 2D engine with arcade physics, lighting and filters, and a UI shell for menus and settings. Phaser publishes an official React and TypeScript template (`phaserjs/template-react-ts`). On 2026-12-04 the template pins Phaser 4.0.0, still describes itself as a Phaser 3 template, and its `dev` and `build` scripts run a `log.js` script that sends an anonymous usage ping to Phaser's servers. The project forbids telemetry.

## Decision

- Use **Phaser 4.2.1** (latest stable on npm), **React 19.3.1** and **Vite 8.4.1**, all pinned to exact versions.
- Do not clone the template. Reuse its proven pattern instead: a React component that owns the Phaser game lifecycle, and an event bus between React and Phaser. Both are rewritten here with stronger guarantees: a typed bridge with two directions and a game factory, so React never imports Phaser.
- Use the `skills/` documentation shipped inside the Phaser 4 package as the reference for Phaser 4 APIs (filters, lighting, scale manager).

## Consequences

No telemetry and no dead code from the template. We maintain the small host component and bridge ourselves, which are covered by tests.
