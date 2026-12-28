# Development

Use Node.js 26 and the pnpm version pinned in `packageManager`. Keep `@types/vscode` aligned with the minimum supported VS Code version.

## Commands

| Command | Evidence |
| --- | --- |
| `pnpm install --frozen-lockfile` | Exact locked dependencies |
| `pnpm test` | Pure Node unit tests |
| `pnpm run check-types` | Strict TypeScript |
| `pnpm run compile` | Development extension and panel bundles |
| `pnpm run package` | Minified production bundles |
| `pnpm run check:performance` | Pure hot-path and bundle budgets |
| `pnpm run media` | Regenerate still and animated covers, previews and social cards |
| `pnpm run check:media` | Dimensions, alpha, GIF loop and size, and deterministic rerender |
| `pnpm run test:integration` | Extension Host activation/configuration/panel tests |
| `pnpm run vsix` | Production VSIX |
| `pnpm run inspect:vsix` | Required/forbidden archive entries and manifest consistency |
| `pnpm run test:vsix` | Package, inspect, install into isolated directories, activate, and apply |
| `pnpm audit --audit-level moderate` | Audit the full dependency tree, including development tools |
| `pnpm run check:release` | Manifest, changelog, README, compatibility, security, command, and setting consistency |

## Architecture

`extension.ts` initializes the local log, composes the status bar and workspace controller, registers commands and forwards lifecycle events. If the initial state load fails, commands stay registered and the next use can retry. Pass only fixed operation names to `logError`. The error itself may contain private paths and must never be printed.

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

Favorites store up to 24 names and colors per profile. The writer acquires an exclusive lock, checks for stale selections and replaces the file atomically. Locks expire after 60 seconds. Reset and factory defaults collect the scope and confirmation before entering the write queue. The queued action rechecks the workspace before changing settings.

The browser bundle starts at `panelClient.ts`; it cannot import `vscode`.

## Ownership rules

Capture the previous value on the first write. Update or restore an owned key only while its current value matches the last extension write, unless the user explicitly chooses to reapply. Keep these baselines in local workspace state. Only workspace settings can travel with a shared project.

Never change Modern UI automatically. Ask before writing the workspace setting. If VS Code rejects that scope, require separate confirmation before applying it to all windows. Record the scope and the previous and last written values so a later restore preserves external changes.

Reuse one left-aligned status item throughout activation. Hide it in an empty window and keep its name, color, tooltip and accessible label in sync when switching workspaces.

Use `MANAGED_COLOR_GROUPS` for every generated, restored, documented, or tested key. Do not introduce a second key list.

## Extension Host tests

`.vscode-test.mjs` creates a temporary workspace and runs the selected version:

```powershell
$env:VSCODE_TEST_VERSION = "1.134.0"
pnpm run test:integration
```

Use `stable` or `insiders` for the other release lanes. The runner caches VS Code under `.vscode-test`. Each run uses a temporary profile and workspace.

The integration suite proves:

- Automatic application of the derived color on first activation.
- Registration of every manifest command, including both favorites commands.
- Explicit application and baseline capture.
- Preservation of external values.
- Restoration of captured values on Clear.
- Scope selection and identity preservation during reset and factory defaults.
- Repeated opening and disposal of the panel.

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
- `media/icon.png` (256 × 256) and `media/icon-512.png` (512 × 512) are the final pre-rendered nine-window PNGs. Do not regenerate them from scripts.
- `media/source/` keeps the pre-rendered icon masters (`icon-1024.png`, `icon-128.png`, `icon-64.png`, `icon-32.png`, `icon-chico-16.png`) and the Sunset VS Code captures.
- Run `pnpm run media` to regenerate the still and animated covers, previews, and English/Spanish social cards (`media/social-preview.png` and `media/social-preview-es.png`, 1200 × 630). It never overwrites `media/icon.png` or `media/icon-512.png`.
- The windows always start with the custom Sunset colors. The GIF uses the captured title, activity and status bars in `media/source/sunset/windows.png` and swatches from `src/palette.ts`. If you recapture the windows, check the frame positions and run `pnpm run check:media`.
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
