import * as crypto from 'crypto';
import { DaemonCommand, SignedMessage } from './protocol';

/**
 * Stateless HMAC signer. The session token is read from an environment
 * variable shared between the extension process and the daemon — neither
 * side persists it to disk.
 */
export class MessageSigner {
  constructor(private readonly tokenEnvVar = 'AGENT_LOCKER_SESSION_TOKEN') {}

  sign(command: DaemonCommand): SignedMessage {
    const signature = crypto
      .createHmac('sha256', this.getToken())
      .update(JSON.stringify(command))
      .digest('hex');
    return { command, signature };
  }

  verify(message: SignedMessage): boolean {
    const expected = crypto
      .createHmac('sha256', this.getToken())
      .update(JSON.stringify(message.command))
      .digest('hex');
    return (
      expected.length === message.signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(message.signature))
    );
  }

  private getToken(): string {
    const token = process.env[this.tokenEnvVar];
    if (!token) {
      throw new Error(`${this.tokenEnvVar} is not set — cannot sign daemon messages`);
    }
    return token;
  }
}
