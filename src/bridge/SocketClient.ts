import * as net from 'net';
import { DaemonResponse, SignedMessage } from './protocol';
import { MessageSerializer } from './MessageSerializer';

/**
 * Manages the Unix domain socket connection to the daemon. One request in
 * flight at a time — the protocol is request/response, not streaming.
 */
export class SocketClient {
  private readonly serializer = new MessageSerializer();

  constructor(private readonly socketPath: string) {}

  send(message: SignedMessage, timeoutMs = 2000): Promise<DaemonResponse> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection(this.socketPath);
      let buffer = '';
      let settled = false;

      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        fn();
      };

      socket.setTimeout(timeoutMs);
      socket.on('timeout', () => finish(() => reject(new Error('Daemon socket timed out'))));
      socket.on('error', (err) => finish(() => reject(err)));

      socket.on('connect', () => {
        socket.write(this.serializer.encode(message));
      });

      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const newlineIndex = buffer.indexOf('\n');
        if (newlineIndex !== -1) {
          const line = buffer.slice(0, newlineIndex);
          finish(() => {
            try {
              resolve(this.serializer.decodeResponse(line));
            } catch (err) {
              reject(err as Error);
            }
          });
        }
      });
    });
  }
}
