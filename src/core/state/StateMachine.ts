import { Mode, SessionState } from '../../types';

export type Transition =
  | { event: 'lock:activate' }
  | { event: 'interval:prompt-open' }
  | { event: 'interval:cooldown-start' }
  | { event: 'timer:expired' }
  | { event: 'early-exit:confirm' };

/**
 * Pure state machine — no side effects, no persistence, no I/O. Mirrors the
 * transition table in the PRD exactly. ExtensionCore drives it and reacts to
 * the resulting state by calling the relevant services.
 */
export class StateMachine {
  constructor(private current: SessionState = 'idle') {}

  get state(): SessionState {
    return this.current;
  }

  /** Returns the next state, or null if the transition is invalid for the current state/mode. */
  next(transition: Transition, mode: Mode): SessionState | null {
    switch (this.current) {
      case 'idle':
        if (transition.event === 'lock:activate' && mode === 'lock') return 'locked';
        if (transition.event === 'interval:prompt-open' && mode === 'interval') return 'interval_open';
        return null;

      case 'locked':
        if (transition.event === 'timer:expired') return 'idle';
        if (transition.event === 'early-exit:confirm') return 'idle';
        return null;

      case 'interval_open':
        if (transition.event === 'interval:cooldown-start') return 'interval_cooldown';
        return null;

      case 'interval_cooldown':
        if (transition.event === 'timer:expired') return 'idle';
        if (transition.event === 'early-exit:confirm') return 'idle';
        return null;
    }
  }

  apply(transition: Transition, mode: Mode): SessionState | null {
    const nextState = this.next(transition, mode);
    if (nextState !== null) {
      this.current = nextState;
    }
    return nextState;
  }

  reset(state: SessionState): void {
    this.current = state;
  }
}
