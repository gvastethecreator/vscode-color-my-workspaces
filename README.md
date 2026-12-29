![Color My Workspaces — the API, docs and website windows cycle through different colors in VS Code](media/cover.gif)

# Color My Workspaces

Give each VS Code workspace a distinct window color. [Try the interactive demo](https://color-my-workspaces.gvaste.dev/) or [view the still image](media/cover.png).

Install from [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=gvastethecreator.color-my-workspaces) or [Open VSX](https://open-vsx.org/extension/gvastethecreator/color-my-workspaces).

## Open a folder and it is painted

The color comes from the folder itself, so it is the same every day. Nothing to set up.

### Change it from the status bar

Click the project name at the bottom left. Pick the folder color or one of 18 ready-made colors.

![The project name in the status bar and the VS Code color picker it opens](media/preview.png)

### Choose what gets painted

Open **Color My Workspaces Settings** to mix your own color or enter a hex value. Click the title bar, activity bar, status bar or command center in the preview to turn its color on or off.

![The interactive window, color picker and workspace settings in VS Code](media/preview-settings.png)

### Take it off whenever you want

**Clear Color** puts your previous settings back. The window stays unpainted until you choose a color again.

## Good to know

The panel uses surface colors to distinguish the editable fields. A check marks the selected swatch.

- Works with local, remote, virtual, saved and multi-root workspaces.
- VS Code can save colors in `.vscode/settings.json` or a `.code-workspace` file. Review those changes before committing. Turn off `workspaceColor.autoApply` to apply colors manually.
- With a High Contrast theme, VS Code keeps its own colors.
- Needs VS Code 1.134 or newer on desktop. No telemetry and no network requests.

[Compatibility](docs/compatibility.md) · [Development](docs/development.md) · [MIT license](LICENSE)
