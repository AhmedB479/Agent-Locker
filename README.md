# Agent-Locker
Can't use what you can't open

A VSCode extension that gives you intentional control over your AI tool usage —
lock yourself out of AI extensions and AI provider domains for a configurable
cooldown period.

## Layout

```
src/
  extension.ts   — activation entry point
  ui/            — Layer 1: webview (stateless UI)
  core/          — Layer 2: state machine + services (orchestration, business logic)
  bridge/        — Layer 3: daemon bridge (socket comms, signing, retry)
daemon/          — Layer 4: standalone elevated process (firewall ops only)
```

See `PRD.md` (or the project docs) for the full architecture and MVP scope.

## Branches

Each architectural layer is implemented on its own branch and merged independently:

- `chore/scaffold` — project scaffold (this branch)
- `feature/ui-layer`
- `feature/extension-core`
- `feature/daemon-bridge`
- `feature/daemon-process`

## Build

```
npm install
npm run compile
```
