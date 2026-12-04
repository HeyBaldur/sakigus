# 0003. Clean architecture with enforced layers

- Status: Accepted
- Date: 2026-12-04

## Context

Game rules must be testable without a browser, and a future account based save system must not require touching the game. Engines and UI frameworks change faster than game rules.

## Decision

Split `src` into `domain`, `application`, `infrastructure` and `presentation`, with dependencies pointing inwards only. `domain` and `application` are pure TypeScript with no Phaser, React or browser APIs. Enforce the rule with ESLint (`no-restricted-imports`, `no-restricted-globals`) and with an architecture test that parses imports.

## Consequences

Rules such as scoring, progress validation and enemy state machines are unit tested in milliseconds. Adapters are swappable. Some wiring code is needed in composition roots (`main.tsx`, `createGame.ts`).
