# 0004. No comments in source code

- Status: Accepted
- Date: 2026-12-04

## Context

The project owner requires code without comments of any kind: line, block, JSDoc, commented-out code or TODO notes. Comments drift from code; names and tests do not.

## Decision

- A local ESLint rule, `local/no-comments` (`tools/eslint/noCommentsRule.js`), reports every comment in linted files, including configuration files.
- Allowed only: `eslint-disable*` and `eslint-enable` directives, `@ts-expect-error`, `prettier-ignore`, `@vite-ignore` and triple slash references. ESLint also reports unused disable directives.
- The rule has its own tests in `tests/tooling/noCommentsRule.test.ts`.
- Explanations live in `docs/` and ADRs. Markdown and YAML files are documentation and may contain prose.

## Consequences

Intent must be expressed with names, small functions and tests. Exceptions stay rare and visible because each needs one of the allowed directives.
