import * as vscode from 'vscode';
import { AgentLockerViewProvider } from './ui';
import { UIEvent } from './types';

// Each layer registers itself here. Core/Bridge implementations land on their
// own branches (feature/extension-core, feature/daemon-bridge) and replace
// the placeholder event handler below.

export function activate(context: vscode.ExtensionContext): void {
  console.log('Agent Locker activated');

  const provider = new AgentLockerViewProvider(context.extensionUri, (event: UIEvent) => {
    // Placeholder until Extension Core lands — routes UI events nowhere yet.
    console.log('Agent Locker UI event', event);
  });

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('agentLocker.panel', provider)
  );

  // Wiring once Core/Bridge exist:
  //   const core = new ExtensionCore(context, provider);
  //   provider's onEvent -> core.handleUIEvent
  //   await core.start();
}

export function deactivate(): void {
  // Safety net: flush any active firewall block via the daemon bridge.
}
