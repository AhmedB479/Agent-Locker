import * as vscode from 'vscode';
import { ExtensionCore, DaemonBridge } from './core';

// UI provider lands on feature/ui-layer; DaemonBridgeService lands on
// feature/daemon-bridge. Both implement the contracts Core depends on
// (ViewProvider / DaemonBridge) — wiring the real implementations in is a
// one-line swap once those branches merge.

/** No-op stand-in until DaemonBridgeService merges. Degrades gracefully, exactly like a real unavailable daemon would. */
const noopDaemon: DaemonBridge = {
  async block() {},
  async unblock() {},
  isAvailable: () => false,
};

let core: ExtensionCore | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  console.log('Agent Locker activated');

  // Replaced by AgentLockerViewProvider once feature/ui-layer merges:
  const provider = {
    postState: (state: unknown) => console.log('Agent Locker view state', state),
  };

  core = new ExtensionCore(context, provider, noopDaemon);
  await core.start();

  // Once the real provider exists:
  //   const provider = new AgentLockerViewProvider(context.extensionUri, (e) => core!.handleUIEvent(e));
  //   context.subscriptions.push(vscode.window.registerWebviewViewProvider('agentLocker.panel', provider));
}

export async function deactivate(): Promise<void> {
  await core?.dispose();
}
