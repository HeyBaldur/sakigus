# 0006. Pin TypeScript 6.0 while the lint toolchain catches up

- Status: Accepted
- Date: 2026-12-04

## Context

The latest TypeScript on npm is 7.0.2, the native compiler. `typescript-eslint` 8.74.0, required for type-aware lint rules, supports TypeScript `>=4.8.4 <6.1.0`.

## Decision

Pin TypeScript to **6.0.3**, the newest version supported by `typescript-eslint`. Revisit when `typescript-eslint` supports TypeScript 7.

## Consequences

Type-aware lint rules work, including strict type-checked rules. We miss the faster native compiler for now.
