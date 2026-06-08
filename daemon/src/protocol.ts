// Mirrors src/bridge/protocol.ts. Duplicated intentionally — the daemon is a
// standalone process with no dependency on the extension or VSCode.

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

export interface SignedMessage {
  command: DaemonCommand;
  signature: string;
}
