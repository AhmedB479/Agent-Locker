# Daemon Process

Standalone, separately-installed process running with elevated OS permissions.
Knows nothing about VSCode, sessions, timers, or users — only how to apply and
remove firewall rules in response to signed `BLOCK` / `UNBLOCK` / `STATUS` commands.

Communicates over a Unix domain socket, validated via HMAC against a session token.

Implemented on `feature/daemon-process` (macOS `pf` first, per MVP).
