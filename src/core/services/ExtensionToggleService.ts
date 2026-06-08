import * as vscode from 'vscode';
import { AIExtension } from '../../types';

/**
 * Enables/disables individual extensions. VSCode has no public API to
 * enable/disable an extension at runtime — the supported mechanism is the
 * `workbench.extensions.action.*` commands, which take effect on reload.
 * We surface per-extension success/failure so Core can report it honestly.
 */
export class ExtensionToggleService {
  async setEnabled(extensions: AIExtension[], enabled: boolean): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    for (const ext of extensions) {
      try {
        await vscode.commands.executeCommand(
          enabled
            ? 'workbench.extensions.action.enableExtension'
            : 'workbench.extensions.action.disableExtension',
          ext.id
        );
        results[ext.id] = true;
      } catch {
        results[ext.id] = false;
      }
    }

    return results;
  }

  async disableAll(extensions: AIExtension[]): Promise<Record<string, boolean>> {
    return this.setEnabled(extensions, false);
  }

  async restoreAll(extensions: AIExtension[]): Promise<Record<string, boolean>> {
    return this.setEnabled(
      extensions.filter((ext) => ext.enabled),
      true
    );
  }
}
