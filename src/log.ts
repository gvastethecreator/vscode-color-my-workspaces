import * as vscode from "vscode";

let channel: vscode.LogOutputChannel | undefined;

export function initLog(context: vscode.ExtensionContext): void {
  channel ??= vscode.window.createOutputChannel("Color My Workspaces", { log: true });
  context.subscriptions.push(channel, { dispose: () => { channel = undefined; } });
}

// Errors can contain paths and settings in their messages, stacks and custom fields.
// Only report fixed operation names and recognized error codes.
const safeCodes = new Set([
  "EACCES", "EBUSY", "EEXIST", "EISDIR", "ENOENT", "ENOSPC", "ENOTDIR", "EPERM", "EROFS",
  "FileExists", "FileNotFound", "FileNotADirectory", "FileIsADirectory", "NoPermissions", "Unavailable",
]);

export function logError(scope: string, error: unknown): void {
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  const detail = typeof code === "string" && safeCodes.has(code) ? code
    : error instanceof SyntaxError ? "SyntaxError"
    : error instanceof TypeError ? "TypeError"
    : "Operation failed";
  channel?.error(`${scope}: ${detail}`);
}
