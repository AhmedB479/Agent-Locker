import { FirewallService } from './FirewallService';

/** Registers crash/exit handlers so firewall rules never outlive the daemon. */
export class CleanupHandler {
  private registered = false;

  constructor(private readonly firewall: FirewallService) {}

  register(): void {
    if (this.registered) return;
    this.registered = true;

    const flush = () => {
      this.firewall.unblockAll().finally(() => process.exit());
    };

    process.on('SIGTERM', flush);
    process.on('SIGINT', flush);
    process.on('exit', () => {
      // Synchronous best-effort — async work won't complete during 'exit'.
      // SIGTERM/SIGINT handlers above cover the graceful-shutdown path.
    });
  }
}
