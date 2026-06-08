import { execFile } from 'child_process';
import { promisify } from 'util';
import { DomainResolver } from './DomainResolver';
import { DaemonStatus } from './protocol';

const execFileAsync = promisify(execFile);

const ANCHOR_NAME = 'agent-locker';
const PF_CONF_ANCHOR_LINE = `anchor "${ANCHOR_NAME}"`;

/**
 * macOS implementation (MVP — Windows/Linux follow in v0.2, see PRD §Architecture/Layer 5).
 * Thin wrapper around `pfctl`: writes a namespaced anchor with block rules for
 * the resolved IPs and loads it. Unblocking flushes the anchor.
 */
export class FirewallService {
  private readonly resolver = new DomainResolver();
  private blockedDomains: string[] = [];

  async block(domains: string[]): Promise<void> {
    const resolved = await this.resolver.resolve(domains);
    const ips = [...resolved.values()].flat();

    if (ips.length === 0) {
      throw new Error('No IPs resolved for blocked domains — refusing to load empty anchor');
    }

    const rules = ips.map((ip) => `block drop out quick to ${ip}`).join('\n') + '\n';

    await execFileAsync('pfctl', ['-a', ANCHOR_NAME, '-f', '-'], { input: rules } as any);
    await execFileAsync('pfctl', ['-E']).catch(() => {
      /* already enabled */
    });

    this.blockedDomains = domains;
  }

  async unblock(): Promise<void> {
    await execFileAsync('pfctl', ['-a', ANCHOR_NAME, '-F', 'all']);
    this.blockedDomains = [];
    this.resolver.clear();
  }

  /** Called by CleanupHandler on crash/exit — must not throw even if nothing was blocked. */
  async unblockAll(): Promise<void> {
    try {
      await this.unblock();
    } catch {
      // Anchor may not exist — nothing to flush.
    }
  }

  status(): DaemonStatus {
    return {
      blocking: this.blockedDomains.length > 0,
      blockedDomains: this.blockedDomains,
    };
  }
}

export { PF_CONF_ANCHOR_LINE };
