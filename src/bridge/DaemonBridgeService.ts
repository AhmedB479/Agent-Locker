import * as os from 'os';
import * as path from 'path';
import { DaemonStatus } from './protocol';
import { MessageSigner } from './MessageSigner';
import { SocketClient } from './SocketClient';
import { RetryHandler } from './RetryHandler';

const DEFAULT_SOCKET_PATH = path.join(os.tmpdir(), 'agent-locker.sock');

/**
 * The only thing Extension Core knows about the daemon. If the daemon is
 * unreachable after retries, callers should fall back to extension-toggle-only
 * behavior (degraded mode) — this service never throws on unavailability for
 * `isAvailable`/`status`, only for `block`/`unblock` which the caller decides
 * how to handle.
 */
export class DaemonBridgeService {
  private readonly signer = new MessageSigner();
  private readonly socket: SocketClient;
  private readonly retry = new RetryHandler();
  private available = true;

  constructor(socketPath: string = DEFAULT_SOCKET_PATH) {
    this.socket = new SocketClient(socketPath);
  }

  async block(domains: string[]): Promise<void> {
    await this.dispatch({ type: 'BLOCK', domains });
  }

  async unblock(): Promise<void> {
    await this.dispatch({ type: 'UNBLOCK' });
  }

  async status(): Promise<DaemonStatus | null> {
    try {
      const response = await this.dispatch({ type: 'STATUS' });
      return response.status ?? null;
    } catch {
      return null;
    }
  }

  isAvailable(): boolean {
    return this.available;
  }

  private async dispatch(command: { type: 'BLOCK' | 'UNBLOCK' | 'STATUS'; domains?: string[] }) {
    try {
      const response = await this.retry.run(() =>
        this.socket.send(this.signer.sign(command))
      );
      this.available = true;
      if (!response.ok) {
        throw new Error(response.error ?? 'Daemon rejected command');
      }
      return response;
    } catch (err) {
      this.available = false;
      throw err;
    }
  }
}
