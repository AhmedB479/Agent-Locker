import * as crypto from 'crypto';
import { DaemonCommand, SignedMessage } from './protocol';

const VALID_TYPES = new Set<DaemonCommand['type']>(['BLOCK', 'UNBLOCK', 'STATUS']);

/** Validates HMAC signatures on every inbound message. Rejects anything malformed — no exceptions. */
export class MessageValidator {
  constructor(private readonly tokenEnvVar = 'AGENT_LOCKER_SESSION_TOKEN') {}

  /** Returns the validated command, or null if the message must be rejected. */
  validate(raw: unknown): DaemonCommand | null {
    if (!this.isSignedMessage(raw)) {
      return null;
    }
    if (!VALID_TYPES.has(raw.command.type)) {
      return null;
    }
    if (!this.signatureMatches(raw)) {
      return null;
    }
    return raw.command;
  }

  private isSignedMessage(raw: unknown): raw is SignedMessage {
    return (
      typeof raw === 'object' &&
      raw !== null &&
      'command' in raw &&
      'signature' in raw &&
      typeof (raw as SignedMessage).signature === 'string' &&
      typeof (raw as SignedMessage).command === 'object'
    );
  }

  private signatureMatches(message: SignedMessage): boolean {
    const token = process.env[this.tokenEnvVar];
    if (!token) {
      return false;
    }
    const expected = crypto
      .createHmac('sha256', token)
      .update(JSON.stringify(message.command))
      .digest('hex');
    const expectedBuf = Buffer.from(expected);
    const actualBuf = Buffer.from(message.signature);
    return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
  }
}
