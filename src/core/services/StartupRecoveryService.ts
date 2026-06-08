import { PersistedState } from '../../types';
import { PersistenceService } from './PersistenceService';
import { DaemonBridge } from '../DaemonBridge';

export type RecoveryOutcome =
  | { action: 'idle' }
  | { action: 'expired' }
  | { action: 'resume'; remainingMs: number; persisted: PersistedState };

/**
 * Runs once on activation. Compares the persisted `lockEndsAt` against wall
 * clock time and decides whether to resume, expire, or stay idle — and
 * re-issues firewall rules with the daemon if a lock is still active (OS
 * firewall rules don't survive reboot; see PRD: Reboot edge case).
 */
export class StartupRecoveryService {
  constructor(
    private readonly persistence: PersistenceService,
    private readonly daemon: DaemonBridge
  ) {}

  async recover(domains: string[]): Promise<RecoveryOutcome> {
    const persisted = this.persistence.read();

    if (persisted.state === 'idle' || persisted.lockEndsAt === null) {
      return { action: 'idle' };
    }

    const remainingMs = persisted.lockEndsAt - Date.now();

    if (remainingMs <= 0) {
      await this.daemon.unblock().catch(() => {});
      await this.persistence.writeTransition(persisted.mode, 'idle', null);
      return { action: 'expired' };
    }

    if (persisted.state === 'locked' || persisted.state === 'interval_cooldown') {
      await this.daemon.block(domains).catch(() => {});
    }

    return { action: 'resume', remainingMs, persisted };
  }
}
