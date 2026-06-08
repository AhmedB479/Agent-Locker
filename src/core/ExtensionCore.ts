import * as vscode from 'vscode';
import { AIExtension, Mode, SessionState, UIEvent, ViewState } from '../types';
import { StateMachine } from './state/StateMachine';
import { DaemonBridge } from './DaemonBridge';
import { ViewProvider } from './ViewProvider';
import { ExtensionDetectorService } from './services/ExtensionDetectorService';
import { ExtensionToggleService } from './services/ExtensionToggleService';
import { TimerService } from './services/TimerService';
import { PersistenceService } from './services/PersistenceService';
import { SessionStatsService } from './services/SessionStatsService';
import { StartupRecoveryService } from './services/StartupRecoveryService';
import { NotificationService } from './services/NotificationService';

const CONFIG_SECTION = 'agentLocker';

/**
 * Owns the state machine and orchestrates every other layer. This is the only
 * place business logic lives — UI is a pure renderer, Bridge is a pure pipe,
 * Daemon knows nothing about sessions.
 */
export class ExtensionCore {
  private readonly machine = new StateMachine();
  private readonly persistence: PersistenceService;
  private readonly stats: SessionStatsService;
  private readonly detector: ExtensionDetectorService;
  private readonly toggle = new ExtensionToggleService();
  private readonly notifications = new NotificationService();
  private readonly recovery: StartupRecoveryService;
  private timer: TimerService;

  private mode: Mode = 'lock';
  private durationMinutes: number;
  private extensions: AIExtension[] = [];
  private earlyExitArmed = false;
  private wasEarlyExit = false;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly view: ViewProvider,
    private readonly daemon: DaemonBridge
  ) {
    this.persistence = new PersistenceService(context.globalState);
    this.stats = new SessionStatsService(this.persistence);
    this.recovery = new StartupRecoveryService(this.persistence, daemon);
    this.detector = new ExtensionDetectorService((extensions) => {
      this.extensions = extensions;
      this.pushState();
    });

    const persisted = this.persistence.read();
    this.mode = persisted.mode;
    this.durationMinutes = this.defaultDurationFor(this.mode);
    this.extensions = this.detector.detect();

    this.timer = this.createTimer();
  }

  async start(): Promise<void> {
    const outcome = await this.recovery.recover(this.getDomains());

    if (outcome.action === 'resume') {
      this.machine.reset(outcome.persisted.state);
      this.mode = outcome.persisted.mode;
      this.timer.resumeFrom(outcome.persisted.lockEndsAt!);
    }

    if (!this.daemon.isAvailable()) {
      this.notifications.daemonUnavailable();
    }

    this.pushState();
  }

  async handleUIEvent(event: UIEvent): Promise<void> {
    switch (event.type) {
      case 'mode:change':
        if (this.machine.state === 'idle') {
          this.mode = event.mode;
          this.durationMinutes = this.defaultDurationFor(this.mode);
          await this.persistTransition(null);
        }
        break;

      case 'timer:set':
        if (this.machine.state === 'idle' && event.minutes > 0) {
          this.durationMinutes = event.minutes;
        }
        break;

      case 'extension:toggle': {
        const ext = this.extensions.find((e) => e.id === event.id);
        if (ext) {
          await this.toggle.setEnabled([ext], event.enabled);
          ext.enabled = event.enabled;
        }
        break;
      }

      case 'lock:activate':
        await this.activateLock();
        break;

      case 'interval:prompt-open':
        await this.openInterval();
        break;

      case 'interval:cooldown-start':
        await this.startCooldown();
        break;

      case 'lock:early-exit-request':
        this.earlyExitArmed = true;
        break;

      case 'lock:early-exit-confirm':
        if (this.earlyExitArmed) {
          this.wasEarlyExit = true;
          await this.endSession('early-exit:confirm');
        }
        this.earlyExitArmed = false;
        break;

      case 'lock:early-exit-cancel':
        this.earlyExitArmed = false;
        break;

      case 'settings:domain-add':
        await this.updateDomains((domains) => [...new Set([...domains, event.domain])]);
        break;

      case 'settings:domain-remove':
        await this.updateDomains((domains) => domains.filter((d) => d !== event.domain));
        break;
    }

    this.pushState();
  }

  async dispose(): Promise<void> {
    this.timer.cancel();
    this.detector.dispose();
    if (this.machine.state !== 'idle') {
      await this.daemon.unblock().catch(() => {});
    }
  }

  // --- Transitions -------------------------------------------------------

  private async activateLock(): Promise<void> {
    if (this.machine.apply({ event: 'lock:activate' }, this.mode) === null) return;

    this.wasEarlyExit = false;
    await this.toggle.disableAll(this.extensions);
    await this.daemon.block(this.getDomains()).catch(() => {});

    const endsAt = this.timer.start(this.durationMinutes * 60 * 1000);
    await this.persistTransition(endsAt);
  }

  private async openInterval(): Promise<void> {
    if (this.machine.apply({ event: 'interval:prompt-open' }, this.mode) === null) return;

    await this.daemon.unblock().catch(() => {});
    await this.persistTransition(null);
  }

  private async startCooldown(): Promise<void> {
    if (this.machine.apply({ event: 'interval:cooldown-start' }, this.mode) === null) return;

    await this.daemon.block(this.getDomains()).catch(() => {});
    const endsAt = this.timer.start(this.durationMinutes * 60 * 1000);
    await this.persistTransition(endsAt);
  }

  private async onTimerExpired(): Promise<void> {
    const previousState = this.machine.state;
    if (this.machine.apply({ event: 'timer:expired' }, this.mode) === null) return;

    await this.daemon.unblock().catch(() => {});
    await this.toggle.restoreAll(this.extensions);
    await this.persistTransition(null);

    if (previousState === 'locked') {
      const updated = await this.stats.recordComplete();
      this.notifications.sessionComplete();
      void updated;
    } else if (previousState === 'interval_cooldown') {
      this.notifications.cooldownExpired();
    }

    this.pushState();
  }

  private async endSession(eventName: 'early-exit:confirm'): Promise<void> {
    const previousState = this.machine.state;
    if (this.machine.apply({ event: eventName }, this.mode) === null) return;

    this.timer.cancel();
    await this.daemon.unblock().catch(() => {});
    await this.toggle.restoreAll(this.extensions);
    await this.persistTransition(null);

    if (this.wasEarlyExit && (previousState === 'locked' || previousState === 'interval_cooldown')) {
      await this.stats.recordBroken();
    }
    this.wasEarlyExit = false;
  }

  // --- Helpers ------------------------------------------------------------

  private createTimer(): TimerService {
    return new TimerService(
      () => void this.onTimerExpired(),
      () => this.pushState()
    );
  }

  private async persistTransition(lockEndsAt: number | null): Promise<void> {
    await this.persistence.writeTransition(this.mode, this.machine.state, lockEndsAt);
  }

  private async updateDomains(transform: (domains: string[]) => string[]): Promise<void> {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
    const updated = transform(this.getDomains());
    await config.update('blockedDomains', updated, vscode.ConfigurationTarget.Global);
  }

  private getDomains(): string[] {
    return vscode.workspace.getConfiguration(CONFIG_SECTION).get<string[]>('blockedDomains', []);
  }

  private defaultDurationFor(mode: Mode): number {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
    return mode === 'lock'
      ? config.get<number>('defaultLockMinutes', 10)
      : config.get<number>('defaultCooldownMinutes', 10);
  }

  private pushState(): void {
    const state: SessionState = this.machine.state;
    this.view.postState({
      mode: this.mode,
      state,
      timeRemainingMs: this.timer.getRemaining(),
      durationMinutes: this.durationMinutes,
      extensions: this.extensions,
      stats: this.stats.getStats(),
      domains: this.getDomains(),
      daemonAvailable: this.daemon.isAvailable(),
    } satisfies ViewState);
  }
}
