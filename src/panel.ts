import { randomBytes } from "node:crypto";
import * as vscode from "vscode";
import type { ChromeElement } from "./managedKeys.ts";
import { folderColor } from "./quickActions.ts";
import { statusIconMarkup } from "./statusIconSvg.ts";
import { STATUS_ICONS } from "./icons.ts";
import { logError } from "./log.ts";
import { PALETTE } from "./palette.ts";
import { parsePanelMessage, SUPPORT_URL, type PanelMessage } from "./panelMessages.ts";
import { escapeHtml, type PanelState } from "./panelState.ts";

let panel: vscode.WebviewPanel | undefined;

export function openColorPanel(
  context: vscode.ExtensionContext,
  getState: () => PanelState,
  onMessage: (message: PanelMessage) => Promise<void>,
): void {
  if (panel) {
    panel.reveal(vscode.ViewColumn.Beside);
    postPanelState(getState());
    return;
  }

  const current = vscode.window.createWebviewPanel(
    "workspaceColor.settings",
    "Color My Workspaces",
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      enableCommandUris: ["workspaceColor.reapply"],
      localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "dist")],
    },
  );
  panel = current;
  current.webview.html = renderHtml(context, current.webview);

  const messageDisposable = current.webview.onDidReceiveMessage((unknownMessage: unknown) => {
    const message = parsePanelMessage(unknownMessage);
    if (!message) {
      return;
    }
    void onMessage(message).catch((error) => {
      logError(`panel ${message.type}`, error);
      void vscode.window.showErrorMessage("Color My Workspaces could not complete that panel action. See the Color My Workspaces output for details.");
    });
  });
  current.onDidDispose(() => {
    messageDisposable.dispose();
    if (panel === current) {
      panel = undefined;
    }
  });
  context.subscriptions.push(current);
}

export function postPanelState(state: PanelState): void {
  void panel?.webview.postMessage({ type: "state", state, folderColor: folderColor() });
}

function renderHtml(context: vscode.ExtensionContext, webview: vscode.Webview): string {
  const nonce = randomBytes(24).toString("base64url");
  const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "dist", "panel.js"));
  const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "dist", "panel.css"));
  const csp = [
    "default-src 'none'",
    `img-src ${webview.cspSource} data:`,
    `style-src ${webview.cspSource}`,
    `script-src 'nonce-${nonce}'`,
  ].join("; ");

  const check = `<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m2 8 4 4 8-9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
  const box = `<span class="box">${check}</span>`;
  const bar = (id: ChromeElement, label: string) =>
    `<button data-flag="${id}" aria-pressed="false">${box}<span>${label}</span></button>`;
  const swatches = PALETTE.map(({ color, label }) =>
    `<button data-color="${color}" title="${escapeHtml(label)} ${color}" aria-label="${escapeHtml(label)}" aria-pressed="false">${check}</button>`,
  ).join("");
  const icons = ["", ...STATUS_ICONS].map((id) => {
    const name = escapeHtml(id || "No icon");
    const glyph = id ? statusIconMarkup(id) : "×";
    return `<button role="option" tabindex="-1" data-icon="${escapeHtml(id)}" title="${name}" aria-label="${name}" aria-selected="false">${glyph}</button>`;
  }).join("");
  const behavior = (id: string, label: string, detail: string) =>
    `<button role="switch" id="${id}" aria-checked="false">${box}<span>${label}<small>${detail}</small></span></button>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>Color My Workspaces</title>
</head>
<body>
  <main hidden>
    <header>
      <h1 id="project"></h1>
      <p id="statusLine" role="status"></p>
      <p id="notice" role="status" hidden>Color cleared. Your previous settings are back</p>
      <p id="conflictNotice" hidden>
        <span id="conflictText"></span>
        <a href="command:workspaceColor.reapply">Paint again and keep mine</a>
      </p>
    </header>
    <section class="window" aria-label="Your window. Press a part to paint it or leave it alone.">
      <div class="title">
        ${bar("titleBar", "Title bar")}
        ${bar("commandCenter", "Command center")}
      </div>
      ${bar("activityBar", "Activity bar")}
      <div class="editor" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="status">
        <button id="pickIcon" title="Choose the icon" aria-haspopup="listbox" aria-expanded="false" aria-controls="iconMenu"></button>
        <input id="label" maxlength="80" aria-label="Name in the status bar" spellcheck="false"/>
        <button id="showLabel" aria-pressed="false" aria-label="Show the name in the status bar">
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3">
            <path d="M1 8Q8 -1 15 8Q8 17 1 8Z"/><circle cx="8" cy="8" r="2"/>
            <path class="slash" d="M2 2 14 14"/>
          </svg>
        </button>
        ${bar("statusBar", "Status bar")}
      </div>
    </section>
    <div id="iconMenu" hidden role="listbox" aria-label="Status bar icon">${icons}</div>
    <section class="colors" aria-label="Color">
      <div class="top">
        <input id="hex" spellcheck="false" aria-label="Color in hex" aria-invalid="false" aria-describedby="hexError"/>
        <button class="link" id="copyHex">Copy</button>
        <div class="actions">
          <button class="link" id="surprise">Surprise me</button>
          <button class="link" id="reset">Clear color</button>
          <button id="applyFromFolder">Use folder color</button>
        </div>
      </div>
      <p id="hexError" hidden role="alert">Write a color like #3b3b8f.</p>
      <div id="field">
        <canvas width="360" height="66" aria-hidden="true"></canvas>
        <div id="home"><span>Folder color</span></div>
        <button id="dot" role="slider" aria-label="Hue and brightness. Use arrows, Shift for steps of ten" aria-valuemin="0" aria-valuemax="360"></button>
      </div>
      <div class="palette" role="group" aria-label="Ready colors">${swatches}</div>
      <div class="sliders">
        <label>Saturation <output for="saturation"></output><input id="saturation" type="range" /></label>
        <label>Contrast <output for="contrast"></output><input id="contrast" type="range" /></label>
      </div>
    </section>
    <section class="behavior" aria-label="Behavior">
      ${behavior("autoApply", "Paint when it opens", "Every time you open this workspace")}
      ${behavior("stepped", "A tone for each bar", "Off makes one flat color")}
      ${behavior("separateBars", "Use the classic bars", "Turns Modern UI off and reloads")}
      <label>Clicking the status bar opens
        <select id="statusBarClick">
          <option value="quick">the quick list</option>
          <option value="full">this panel</option>
        </select>
      </label>
    </section>
    <footer>
      <button id="resetSettings">Go back to inherited settings</button>
      <button id="setDefaults">Factory defaults</button>
      <a href="${SUPPORT_URL}" id="supportLink">Star it on GitHub</a>
    </footer>
  </main>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}
