import { DaemonResponse, SignedMessage } from './protocol';

/** Newline-delimited JSON over the socket — simplest framing that avoids partial-read bugs. */
export class MessageSerializer {
  encode(message: SignedMessage): Buffer {
    return Buffer.from(JSON.stringify(message) + '\n', 'utf8');
  }

  decodeResponse(raw: string): DaemonResponse {
    const parsed = JSON.parse(raw.trim());
    if (typeof parsed.ok !== 'boolean') {
      throw new Error('Malformed daemon response: missing "ok" field');
    }
    return parsed as DaemonResponse;
  }
}
