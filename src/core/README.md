# Extension Core Layer

Owns the state machine, orchestration, and persistence. All business logic lives here.

- `state/` — the lock/interval state machine
- `services/` — ExtensionDetector, ExtensionToggle, Timer, Persistence, SessionStats, StartupRecovery, Notification

Implemented on `feature/extension-core`.
