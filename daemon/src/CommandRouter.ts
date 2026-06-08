import { DaemonCommand, DaemonResponse } from './protocol';
import { FirewallService } from './FirewallService';

/** Routes validated commands to the firewall service. Only BLOCK/UNBLOCK/STATUS exist — anything else was already rejected by MessageValidator. */
export class CommandRouter {
  constructor(private readonly firewall: FirewallService) {}

  async route(command: DaemonCommand): Promise<DaemonResponse> {
    try {
      switch (command.type) {
        case 'BLOCK':
          await this.firewall.block(command.domains ?? []);
          return { ok: true, status: this.firewall.status() };
        case 'UNBLOCK':
          await this.firewall.unblock();
          return { ok: true, status: this.firewall.status() };
        case 'STATUS':
          return { ok: true, status: this.firewall.status() };
      }
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }
}
