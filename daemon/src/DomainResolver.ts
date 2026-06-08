import { lookup } from 'dns/promises';

/** Resolves domain names to IPs at block time and caches for the session — required for IP-based firewall rules (e.g. Windows netsh, pf tables). */
export class DomainResolver {
  private readonly cache = new Map<string, string[]>();

  async resolve(domains: string[]): Promise<Map<string, string[]>> {
    await Promise.all(
      domains.map(async (domain) => {
        if (this.cache.has(domain)) return;
        try {
          const records = await lookup(domain, { all: true });
          this.cache.set(domain, records.map((r) => r.address));
        } catch {
          this.cache.set(domain, []);
        }
      })
    );
    return new Map(domains.map((d) => [d, this.cache.get(d) ?? []]));
  }

  clear(): void {
    this.cache.clear();
  }
}
