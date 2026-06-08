// Wire format shared between the bridge and the daemon. Kept intentionally
// tiny — only three commands ever exist (see PRD: Daemon Process layer).

export type DaemonCommandType = 'BLOCK' | 'UNBLOCK' | 'STATUS';

export interface DaemonCommand {
  type: DaemonCommandType;
  domains?: string[];
}

export interface DaemonStatus {
  blocking: boolean;
  blockedDomains: string[];
}

export interface DaemonResponse {
  ok: boolean;
  status?: DaemonStatus;
  error?: string;
}

/** Signed envelope sent over the socket. `signature` = HMAC-SHA256(JSON(command), token). */
export interface SignedMessage {
  command: DaemonCommand;
  signature: string;
}
