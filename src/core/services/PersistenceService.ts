import * as vscode from 'vscode';
import { Mode, PersistedState, SessionState, SessionStats } from '../../types';

const STORAGE_KEY = 'agentLocker.state';

const DEFAULT_STATE: PersistedState = {
  mode: 'lock',
  state: 'idle',
  lockEndsAt: null,
  sessionStats: { completed: 0, broken: 0, streak: 0 },
};

/**
 * Single source of truth on disk. In-memory state is never authoritative —
 * every transition is written here immediately (see PRD: State persistence).
 */
export class PersistenceService {
  constructor(private readonly globalState: vscode.Memento) {}

  read(): PersistedState {
    return this.globalState.get<PersistedState>(STORAGE_KEY, DEFAULT_STATE);
  }

  async write(state: PersistedState): Promise<void> {
    await this.globalState.update(STORAGE_KEY, state);
  }

  async writeTransition(
    mode: Mode,
    state: SessionState,
    lockEndsAt: number | null
  ): Promise<void> {
    const current = this.read();
    await this.write({ ...current, mode, state, lockEndsAt });
  }

  async writeStats(sessionStats: SessionStats): Promise<void> {
    const current = this.read();
    await this.write({ ...current, sessionStats });
  }
}
