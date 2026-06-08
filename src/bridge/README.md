# Daemon Bridge Layer

Thin communication layer between Extension Core and the daemon process.
Owns the socket connection, message signing, serialization, and retry logic.

Exposes `block()`, `unblock()`, `status()`, `isAvailable()` to Extension Core.
Falls back to degraded (extension-toggle-only) mode if the daemon is unreachable.

Implemented on `feature/daemon-bridge`.
