/**
 * The interface Extension Core depends on. Implemented by
 * `DaemonBridgeService` (src/bridge — feature/daemon-bridge branch). Defined
 * here so Core only depends on a contract, never on Bridge internals — the
 * two layers merge independently per the PRD's "no layer reaches past its
 * neighbor" rule.
 */
export interface DaemonBridge {
  block(domains: string[]): Promise<void>;
  unblock(): Promise<void>;
  isAvailable(): boolean;
}
