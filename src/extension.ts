import * as vscode from "vscode";
import { createLog, logError } from "./log.ts";
import { StatusController } from "./statusController.ts";
import { WorkspaceColorController } from "./workspaceColorController.ts";

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  createLog(context);
  const status = new StatusController();
  const controller = new WorkspaceColorController(context, status);
  context.subscriptions.push(status, controller);

  const register = (command: string, action: () => Promise<void>) => {
    context.subscriptions.push(
      vscode.commands.registerCommand(command, async () => {
        try {
          await action();
        } catch (error) {
          logError(command, error);
          await vscode.window.showErrorMessage("Color My Workspaces could not complete that action. See the Color My Workspaces output for details.");
        }
      }),
    );
  };

  register("workspaceColor.applyFromFolder", () => controller.runApplyFromFolder());
  register("workspaceColor.pick", () => controller.runPick());
  register("workspaceColor.quickActions", () => controller.runQuickActions());
  register("workspaceColor.openPanel", () => controller.openPanel());
  register("workspaceColor.surprise", () => controller.runSurprise());
  register("workspaceColor.reset", () => controller.runClear());
  register("workspaceColor.resetSettings", () => controller.runResetSettings());
  register("workspaceColor.setDefaults", () => controller.runSetDefaults());
  register("workspaceColor.favorites", () => controller.runFavorites());
  register("workspaceColor.saveFavorite", () => controller.runSaveFavorite());
  register("workspaceColor.reapply", () => controller.runReapply());

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (
        event.affectsConfiguration("workspaceColor") ||
        event.affectsConfiguration("workbench.colorCustomizations") ||
        event.affectsConfiguration("workbench.experimental.modernUI") ||
        event.affectsConfiguration("workbench.activityBar.location")
      ) {
        controller.scheduleRefresh();
      }
    }),
    vscode.workspace.onDidChangeWorkspaceFolders(() => controller.scheduleRefresh()),
    vscode.window.onDidChangeActiveColorTheme(() => controller.scheduleRefresh()),
  );

  // Activation must not fail: commands stay registered, and every feature loads its state on first use.
  try {
    await controller.initialize();
  } catch (error) {
    logError("initialize", error);
  }
}

export function deactivate(): void {}
