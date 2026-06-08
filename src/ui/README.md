# UI Layer (Webview)

Stateless. Renders `ViewState` pushed from Extension Core and emits `UIEvent`s back via `postMessage`.
Owns no business logic, never touches the VSCode API or daemon directly.

Implemented on `feature/ui-layer`.
