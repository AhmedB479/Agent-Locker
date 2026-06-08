import * as vscode from 'vscode';

/** Stateless wrapper around vscode.window notifications — kept separate so Core never calls the VSCode API directly for messaging. */
export class NotificationService {
  cooldownExpired(): void {
    vscode.window.showInformationMessage('Agent Locker: cooldown over — you can prompt again.');
  }

  daemonUnavailable(): void {
    vscode.window.showWarningMessage(
      'Agent Locker: firewall daemon unavailable — falling back to extension toggling only.'
    );
  }

  sessionComplete(): void {
    vscode.window.showInformationMessage('Agent Locker: session complete. Nice work.');
  }
}
