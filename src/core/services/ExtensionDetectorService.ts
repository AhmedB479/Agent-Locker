import * as vscode from 'vscode';
import { AIExtension } from '../../types';

/** Publisher IDs of known AI coding-assistant extensions. Manual override of the list happens via settings, not here. */
const KNOWN_AI_PUBLISHERS = [
  'github.copilot',
  'github.copilot-chat',
  'codeium.codeium',
  'continue.continue',
  'tabnine.tabnine-vscode',
  'anysphere.cursor',
];

/** Detects installed AI extensions by publisher/extension ID and refreshes on install/uninstall. */
export class ExtensionDetectorService implements vscode.Disposable {
  private readonly disposable: vscode.Disposable;

  constructor(private readonly onChange: (extensions: AIExtension[]) => void) {
    this.disposable = vscode.extensions.onDidChange(() => this.onChange(this.detect()));
  }

  detect(): AIExtension[] {
    return vscode.extensions.all
      .filter((ext) => KNOWN_AI_PUBLISHERS.includes(ext.id.toLowerCase()))
      .map((ext) => ({
        id: ext.id,
        name: (ext.packageJSON?.displayName as string) ?? ext.id,
        iconPath: ext.packageJSON?.icon as string | undefined,
        enabled: ext.isActive,
      }));
  }

  dispose(): void {
    this.disposable.dispose();
  }
}
