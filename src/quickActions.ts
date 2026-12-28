import * as vscode from "vscode";
import { STATUS_ICONS } from "./icons.ts";
import { colorFromIdentity } from "./color.ts";
import { projectDisplayName, workspaceIdentity } from "./identity.ts";
import { chromeTones } from "./panelState.ts";
import type { PaletteSwatch } from "./palette.ts";

export type StatusAction =
  | { type: "color"; color: string }
  | { type: "surprise" }
  | { type: "folder" }
  | { type: "copy" }
  | { type: "settings" }
  | { type: "favorites" }
  | { type: "saveFavorite" }
  | { type: "toggleLabel" }
  | { type: "toggleIcon" }
  | { type: "pickIcon" }
  | { type: "reapply" }
  | { type: "reset" };

type PaletteItem = vscode.QuickPickItem & { color: string };
type ActionItem = vscode.QuickPickItem & { action?: StatusAction };
type IconItem = vscode.QuickPickItem & { iconId: string };

export function folderColor(): string | undefined {
  const identity = workspaceIdentity({
    workspaceFile: vscode.workspace.workspaceFile,
    folders: vscode.workspace.workspaceFolders?.map(({ uri }) => uri) ?? [],
    override: vscode.workspace.getConfiguration("workspaceColor").get<string>("identity"),
    platform: process.platform === "win32" ? "win32" : "posix",
  });
  return identity && colorFromIdentity(identity);
}

export function colorSwatchIcon(hex: string): vscode.Uri {
  const tones = chromeTones(hex, true);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
    <path fill="${tones.titleBar}" d="M0 2h16v4H0z"/>
    <path fill="${tones.activityBar}" d="M0 6h4v5H0z"/>
    <path fill="${tones.statusBar}" d="M0 11h16v4H0z"/>
  </svg>`;
  return vscode.Uri.parse(`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`);
}

function paletteItems(palette: readonly PaletteSwatch[], currentColor?: string): PaletteItem[] {
  return palette.map((item) => {
    const icon = colorSwatchIcon(item.color);
    return {
      label: item.label,
      description: item.color,
      picked: currentColor === item.color,
      color: item.color,
      iconPath: { light: icon, dark: icon },
    };
  });
}

export async function pickPaletteColor(
  palette: readonly PaletteSwatch[],
  currentColor?: string,
): Promise<string | undefined> {
  const picked = await vscode.window.showQuickPick(paletteItems(palette, currentColor), {
    title: "Color My Workspaces",
    placeHolder: "Pick a color",
    matchOnDescription: true,
  });
  return picked?.color;
}

type StatusOptions = {
  palette: readonly PaletteSwatch[];
  currentColor?: string;
  showStatusBarLabel: boolean;
  showStatusBarIcon?: boolean;
  applied?: boolean;
  conflictCount?: number;
};

export function statusActionItems(input: StatusOptions): ActionItem[] {
  const folder = folderColor();
  const active = input.applied ? input.currentColor : undefined;
  const items: ActionItem[] = [
    {
      label: "Folder color",
      description: `Always the same for this folder${folder && folder === active ? " · in use" : ""}`,
      iconPath: folder ? colorSwatchIcon(folder) : new vscode.ThemeIcon("folder"),
      action: { type: "folder" },
    },
    ...paletteItems(input.palette, active).map((item) => ({
      ...item,
      description: item.picked ? `${item.color} · in use` : item.color,
      action: { type: "color" as const, color: item.color },
    })),
    { kind: vscode.QuickPickItemKind.Separator, label: "" },
    { label: "$(symbol-color) Surprise me", action: { type: "surprise" } },
    { label: "$(star-empty) Favorites", action: { type: "favorites" } },
  ];
  if (input.currentColor) {
    items.push(
      { label: "$(add) Save this color as a favorite", action: { type: "saveFavorite" } },
      { label: "$(copy) Copy color", description: input.currentColor, action: { type: "copy" } },
    );
  }
  items.push(
    {
      label: input.showStatusBarLabel ? "$(eye-closed) Hide the name" : "$(eye) Show the name",
      action: { type: "toggleLabel" },
    },
    { label: "$(symbol-misc) Choose the icon", action: { type: "pickIcon" } },
    {
      label: input.showStatusBarIcon ? "$(eye-closed) Hide the icon" : "$(eye) Show the icon",
      action: { type: "toggleIcon" },
    },
  );
  if (input.conflictCount) {
    items.push({ label: "$(sync) Paint again and keep mine", action: { type: "reapply" } });
  }
  if (input.applied) {
    items.push({ label: "$(trash) Clear color", action: { type: "reset" } });
  }
  items.push({ label: "$(gear) Open settings", action: { type: "settings" } });
  return items;
}

export async function pickCodicon(current?: string): Promise<string | undefined> {
  const items: IconItem[] = STATUS_ICONS.map((id) => ({
    label: `$(${id}) ${id}`,
    picked: current === id,
    iconId: id,
  }));
  const picked = await vscode.window.showQuickPick(items, {
    title: "Status bar icon",
    placeHolder: "Pick a Codicon for this workspace",
  });
  return picked?.iconId;
}

export async function pickStatusAction(input: StatusOptions): Promise<StatusAction | undefined> {
  const name = projectDisplayName({
    customLabel: vscode.workspace.getConfiguration("workspaceColor").get<string>("label"),
    workspaceName: vscode.workspace.name,
    folders: vscode.workspace.workspaceFolders?.map(({ uri }) => uri) ?? [],
  });
  const picker = vscode.window.createQuickPick<ActionItem>();
  picker.title = `Color for ${name ?? "Workspace"}`;
  picker.placeholder = "Pick a color";
  picker.matchOnDescription = true;
  picker.items = statusActionItems(input);
  return new Promise((resolve) => {
    picker.onDidChangeActive((items) => {
      picker.prompt = items.length ? undefined : "No match";
    });
    picker.onDidAccept(() => {
      const action = picker.selectedItems[0]?.action;
      if (action) {
        resolve(action);
        picker.hide();
      }
    });
    picker.onDidHide(() => {
      picker.dispose();
      resolve(undefined);
    });
    picker.show();
  });
}
