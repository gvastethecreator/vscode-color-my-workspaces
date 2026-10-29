import * as vscode from "vscode";

let channel: vscode.LogOutputChannel | undefined;

export function createLog(context: vscode.ExtensionContext): void {
  channel ??= vscode.window.createOutputChannel("Color My Workspaces", { log: true });
  context.subscriptions.push(channel, {
    dispose: () => {
      channel = undefined;
    },
  });
}

export function logError(scope: string, error: unknown): void {
  const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
  channel?.error(`${scope}: ${detail}`);
}
