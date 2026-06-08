// Shared types across all layers (UI <-> Core <-> Bridge).

export type Mode = 'lock' | 'interval';

export type SessionState =
  | 'idle'
  | 'locked'
  | 'interval_open'
  | 'interval_cooldown';

export interface AIExtension {
  id: string;
  name: string;
  iconPath?: string;
  enabled: boolean;
}

export interface SessionStats {
  completed: number;
  broken: number;
  streak: number;
}

export interface PersistedState {
  mode: Mode;
  state: SessionState;
  lockEndsAt: number | null;
  sessionStats: SessionStats;
}

// Events emitted by the UI (webview -> Extension Core)
export type UIEvent =
  | { type: 'mode:change'; mode: Mode }
  | { type: 'extension:toggle'; id: string; enabled: boolean }
  | { type: 'timer:set'; minutes: number }
  | { type: 'lock:activate' }
  | { type: 'lock:deactivate' }
  | { type: 'lock:early-exit-request' }
  | { type: 'lock:early-exit-confirm' }
  | { type: 'lock:early-exit-cancel' }
  | { type: 'interval:prompt-open' }
  | { type: 'interval:cooldown-start' }
  | { type: 'settings:domain-add'; domain: string }
  | { type: 'settings:domain-remove'; domain: string };

// View model pushed from Extension Core -> UI
export interface ViewState {
  mode: Mode;
  state: SessionState;
  timeRemainingMs: number;
  durationMinutes: number;
  extensions: AIExtension[];
  stats: SessionStats;
  domains: string[];
  daemonAvailable: boolean;
}
