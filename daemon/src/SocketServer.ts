import * as net from 'net';
import * as fs from 'fs';
import { MessageValidator } from './MessageValidator';
import { CommandRouter } from './CommandRouter';
import { DaemonResponse } from './protocol';

/**
 * Listens on a Unix domain socket. Filesystem permissions on the socket file
 * (0600, owner-only) are the access boundary — only processes running as the
 * same user can connect.
 */
export class SocketServer {
  private server?: net.Server;

  constructor(
    private readonly socketPath: string,
    private readonly validator: MessageValidator,
    private readonly router: CommandRouter
  ) {}

  start(): void {
    if (fs.existsSync(this.socketPath)) {
      fs.unlinkSync(this.socketPath);
    }

    this.server = net.createServer((socket) => {
      let buffer = '';

      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          this.handleLine(socket, line);
        }
      });
    });

    this.server.listen(this.socketPath, () => {
      fs.chmodSync(this.socketPath, 0o600);
    });
  }

  stop(): void {
    this.server?.close();
    if (fs.existsSync(this.socketPath)) {
      fs.unlinkSync(this.socketPath);
    }
  }

  private async handleLine(socket: net.Socket, line: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      this.reply(socket, { ok: false, error: 'Malformed JSON' });
      return;
    }

    const command = this.validator.validate(parsed);
    if (!command) {
      this.reply(socket, { ok: false, error: 'Rejected: invalid or unsigned message' });
      return;
    }

    const response = await this.router.route(command);
    this.reply(socket, response);
  }

  private reply(socket: net.Socket, response: DaemonResponse): void {
    socket.write(JSON.stringify(response) + '\n');
  }
}
