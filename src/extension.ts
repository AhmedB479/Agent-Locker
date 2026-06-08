import * as vscode from 'vscode';

// Each layer registers itself here. Implementations land on their own
// branches (feature/ui-layer, feature/extension-core, feature/daemon-bridge).

export function activate(context: vscode.ExtensionContext): void {
  console.log('Agent Locker activated');

  // Wiring placeholders — filled in by the layers below as they merge in:
  //   const core = new ExtensionCore(context);
  //   const provider = new AgentLockerViewProvider(context.extensionUri, core);
  //   context.subscriptions.push(
  //     vscode.window.registerWebviewViewProvider('agentLocker.panel', provider)
  //   );
  //   await core.start();
}

export function deactivate(): void {
  // Safety net: flush any active firewall block via the daemon bridge.
}
