# 0008. Save port with an in-memory implementation only

- Status: Accepted
- Date: 2026-12-04

## Context

Players will eventually save progress to an account. For now there are no accounts, no backend and no persistent saves, and nothing should be built that the account system would have to undo.

## Decision

- `GameProgress` is serializable, versioned (`schemaVersion`) and validated on read.
- `SaveGameRepository` (`load`, `save`, `clear`) is an asynchronous port in `application`.
- `InMemorySaveGameRepository` is the only implementation. It stores a serialized snapshot so every save is exercised through serialization and validation.
- No `localStorage`, network calls or authentication for progress.

## Consequences

Progress is lost when the page is closed. The future account system adds a remote repository and a migration for older schema versions without changing game code.
