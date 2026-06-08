# Agent Locker Daemon

Standalone, separately-installed process that runs with elevated OS permissions.
It knows nothing about VSCode, sessions, timers, or users — only how to apply and
remove firewall rules in response to signed `BLOCK` / `UNBLOCK` / `STATUS` commands
received over a Unix domain socket.

## Modules

- `SocketServer` — listens on the Unix domain socket (0600 permissions)
- `MessageValidator` — verifies HMAC signatures against `AGENT_LOCKER_SESSION_TOKEN`
- `CommandRouter` — routes validated commands to the firewall service
- `FirewallService` — macOS `pf` wrapper (MVP); Windows/Linux planned for v0.2
- `DomainResolver` — resolves + caches domain → IP for the session
- `CleanupHandler` — flushes firewall rules on crash/SIGTERM/SIGINT

## Run

```
npm install
npm run compile
AGENT_LOCKER_SESSION_TOKEN=<token> npm start
```
