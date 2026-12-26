# Development

Use pnpm 12.1. Do not switch package managers.

## Commands

| Command | Evidence |
| --- | --- |
| `pnpm install --frozen-lockfile` | Exact locked dependencies |
| `pnpm test` | Pure Node unit tests |
| `pnpm run check-types` | Strict TypeScript |
| `pnpm run compile` | Development extension and panel bundles |
| `pnpm run package` | Minified production bundles |
| `pnpm run check:performance` | Pure hot-path and bundle budgets |
| `pnpm run check:media` | Dimensions, alpha, and deterministic rerender |
| `pnpm run test:integration` | Extension Host activation/configuration/panel tests |
| `pnpm run vsix` | Production VSIX |
| `pnpm run inspect:vsix` | Required/forbidden archive entries and manifest consistency |
| `pnpm run test:vsix` | Package, inspect, install into isolated directories, activate, and apply |
| `pnpm run check:release` | Manifest, changelog, README, compatibility, security, command, and setting consistency |

## Architecture

`extension.ts` only composes the Status Bar and workspace controller, registers commands, and forwards lifecycle events.

Pure modules:

- `managedKeys.ts`: versioned surface/key registry;
- `ownership.ts`: plans apply/clear and resolves ownership conflicts;
- `identity.ts`: canonical URI identity;
- `localState.ts`: versioned local migration state;
- `color.ts` and `chrome.ts`: color math and generated VS Code keys;
- `compatibility.ts`: classic/modern/unknown shell result;
- `statusDisplay.ts`: Status Bar presentation;
- `panelMessages.ts`: exact runtime parser;
- `writeQueue.ts`: serialized/coalesced work.

VS Code boundaries:

- `workspaceColorController.ts`;
- `statusController.ts`;
- `panel.ts`;
- `quickActions.ts`.

The browser bundle starts at `panelClient.ts`; it cannot import `vscode`.

## Ownership rules

Read the ADRs before editing color persistence. The non-negotiable rule is:

> update or restore an owned key only while the current value matches the last extension write, unless the user explicitly chooses reapply.

Use `MANAGED_COLOR_GROUPS` for every generated, restored, documented, or tested key. Do not introduce a second key list.

## Extension Host tests

`.vscode-test.mjs` creates a temporary workspace and runs the selected version:

```powershell
$env:VSCODE_TEST_VERSION = "1.134.0"
pnpm run test:integration
```

Use `stable` or `insiders` for the other release lanes. The test profile lives under `.vscode-test` and is isolated from the normal VS Code profile.

The integration suite proves:

- activation without configuration mutation;
- public command registration;
- explicit application and baseline capture;
- external-value preservation;
- Clear restoration;
- Reset restoration/settings removal;
- repeated panel open/dispose.

## Panel security

- incoming messages are `unknown` until `parsePanelMessage` accepts exact keys/types;
- the script nonce comes from `node:crypto`;
- CSP is `default-src 'none'`;
- `localResourceRoots` contains only `dist`;
- CSS and JavaScript are bundled local resources;
- dynamic values use DOM properties and `textContent`;
- only `SUPPORT_URL` can open externally;
- the only allowed command link is `workspaceColor.reapply`, which asks before replacing external changes;
- `retainContextWhenHidden` stays off.

## Theme keys

The registry covers:

- `titleBar.*` and `sash.hoverBorder`;
- `activityBar.*`, `activityBarBadge.*`, and `activityBarTop.*`;
- `statusBar.*`, `statusBarItem.*`, and remote/debugging keys;
- `commandCenter.*`.

Modern UI omits title/activity/status borders. High-contrast themes supply an empty desired set, which restores baselines until a normal theme returns.

## Generated artifacts

- `dist/`, `dist-test/`, `.vscode-test/`, and `*.vsix` are ignored.
- `media/source/color-my-workspaces-approved.png` is the accepted icon source asset.
- The approved icon remains raster throughout the pipeline; do not recreate an SVG interpretation.
- `pnpm run icons` regenerates the committed icon and social PNGs. The social image uses the 1200 × 560 workspace preview and the current icon.
- The VSIX excludes source, tests, scripts, docs, source maps, scratch data, and high-resolution/source media.

## Extension commands

- `workspaceColor.applyFromFolder` — Apply Color from Folder
- `workspaceColor.pick` — Pick Color
- `workspaceColor.quickActions` — Change Color...
- `workspaceColor.surprise` — Surprise Me
- `workspaceColor.reset` — Clear Color
- `workspaceColor.resetSettings` — Reset to Inherited Settings...
- `workspaceColor.setDefaults` — Apply Factory Defaults...
- `workspaceColor.reapply` — Reapply Color and Take Ownership
- `workspaceColor.openPanel` — Open Color My Workspaces Settings
- `workspaceColor.favorites` — Favorite Colors...
- `workspaceColor.saveFavorite` — Save Current Color as Favorite...

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `workspaceColor.color` | empty | Saved hex color; empty uses the stable derived color |
| `workspaceColor.autoApply` | `true` | Apply and reapply on workspace open unless overridden |
| `workspaceColor.identity` | empty | Stable identity override for color derivation |
| `workspaceColor.label` | empty | Status Bar name; empty uses the workspace or folder name |
| `workspaceColor.showStatusBarLabel` | `true` | Show the workspace name |
| `workspaceColor.icon` | empty | Status Bar Codicon id |
| `workspaceColor.showStatusBarIcon` | `false` | Show the selected or default icon |
| `workspaceColor.statusBarClick` | `quick` | Open Quick settings or Full settings |
| `workspaceColor.stepped` | `true` | Use a different tone on each surface |
| `workspaceColor.titleBar` | `true` | Color the title bar and window shell |
| `workspaceColor.activityBar` | `true` | Color the activity bar; without an override, disable top/bottom under Modern UI and enable side/classic layouts |
| `workspaceColor.statusBar` | `true` | Color the Status Bar |
| `workspaceColor.commandCenter` | `true` | Color the command center |

All extension settings use workspace-window scope.
