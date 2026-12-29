# Changelog

All notable changes to Color My Workspaces are documented in this file.

## [0.1.4] - 2026-12-29

- The panel uses surface colors to distinguish the editable fields. A check marks the selected swatch.

## [0.1.3] - 2026-12-26

- Click a bar in the settings preview to turn its color on or off. Pick a shade on the spectrum, enter a hex value, or change the workspace name and icon in the same panel.
- Open the workspace name in the status bar to see the folder color and all 18 swatches before the other actions. The current choice is marked. Saving a favorite now confirms “Saved as a favorite”.
- The panel adapts to narrow columns, light and high-contrast themes, keyboard input and reduced motion.
- Nine colored windows form the new icon. The animated cover shows how different colors distinguish projects in VS Code.
- Restored the 0.1.2 fixes in the source repository. Existing favorites keep their names and colors. The local output channel now reports the failed operation and a recognized error code or category without recording paths, messages or stack traces.
- The release workflow supports trusted publishing (OIDC) for Marketplace and Open VSX. A configured `VSCE_PAT` or `OVSX_PAT` takes precedence for its registry.
- Extension Host tests check every contributed command and allow for slower settings writes. The VSIX checks select the version in `package.json`.
- Updated development dependencies and locked transitive fixes for `cross-spawn`, `parse5` and `semver` advisories.

## [0.1.2] - 2026-10-29

- A crashed window no longer blocks Favorite Colors indefinitely. The next update replaces a `favorites.lock` that is at least 60 seconds old. A fresh lock still blocks concurrent updates.
- Failed commands, panel actions and workspace color writes now log their cause to a "Color My Workspaces" output channel, and the error message points to it.
- Activation no longer fails if the initial state load throws. The error is logged, commands stay registered, and state loads again on first use or the next settings change.
- Reset to Inherited Settings and Apply Factory Defaults ask for the scope and confirmation before taking the write queue, so other color updates are not delayed while a dialog is open.
- The VSIX no longer includes `CONTEXT.md`.
- Updated development dependencies (`@types/node` 26.6.6, `@vscode/vsce` 4.1.0).

## [0.1.1] - 2026-10-26

- Refreshed README screenshots from the packaged extension running in stable VS Code.
- Fixed: an ignored conflict or reload notification could block every later color change and activation. Automatic refreshes keep external values without a prompt; explicit actions ask with a modal choice. A failed automatic write reports once per session.
- Fixed: install no longer fails on Linux, macOS, or Windows ARM because of a Windows-only TypeScript binary dependency.
- Favorite Colors supports up to 24 named colors across projects in the current user's extension storage. Save does not apply a color. Apply uses the existing color ownership controller. Rename and Delete reject stale selections from another window. An exclusive storage lock and atomic file replacement prevent concurrent windows from overwriting changes. A crashed writer can leave a lock; close all VS Code windows before removing that lock from extension storage. Preferences exclude the current color, label and identity. Clear Color remains the operation that restores owned workbench colors.

## [0.1.0] - Local candidate

### Added

- Automatic first-run application and reapplication, enabled by default with a per-workspace override
- Versioned URI identity, local state, managed-key registry, baselines, generations, and 0.0.x migration
- External-change conflict choices: keep, reapply with a new baseline, or stop managing affected surfaces
- Reversible Clear and Reset behavior
- A Set defaults action that writes factory settings to user and workspace scope. Workspace color, label, and identity stay local.
- One accessible Status Bar controller and a Reapply command
- Structured classic/modern/unknown shell compatibility and reversible Modern UI scope handling
- High-contrast suspension and WCAG contrast-ratio foreground selection
- Runtime panel-message validation, cryptographic CSP nonce, bundled local assets, and DOM-only dynamic rendering
- Windows/macOS/Linux, minimum/stable/Insiders Extension Host CI matrix
- Isolated VSIX install/activation smoke test, deterministic media check, performance budgets, and independent Marketplace/Open VSX release jobs
- PDR, ADRs, compatibility, security, performance, and rollback documentation

### Changed

- An unset Activity Bar option is disabled for top or bottom placement under Modern UI and enabled for side placement or classic UI
- Default palette colors are 15% more saturated, and Surprise Me now varies saturation, brightness, and contrast
- Status Bar identity returns to the maximum finite left-side priority
- Status icon SVGs now retain their namespace so the picker and live preview render correctly
- Workspace identity now prefers the saved workspace URI or length-prefixed sorted folder URIs and keeps remote scheme/authority/path semantics
- Generated colors use black/white fallback when the normal foreground tokens cannot reach 4.5:1
- The panel no longer retains hidden webview context and uses external JavaScript/CSS
- Extension orchestration is split into ownership, identity, compatibility, status, panel, state, and queue modules
- Package version and minimum VS Code version are now 0.1.0 and 1.134

### Removed

- The separate two-item Status Bar controller
- Destructive key-list merging that could delete pre-existing or external values
- Obsolete `merge.ts` ownership path

## [0.0.34] - 2026-08-31

### Changed

- Skip title bar, activity bar, and status bar borders when Modern UI is on so the window shell stays one surface
- Tighten the README header, badges, and Getting started section

## [0.0.33] - 2026-08-31

### Changed

- Smaller VSIX: drop the bundled Codicon font; the settings panel uses a Codicon SVG subset
- README uses the local extension icon on the right instead of a banner
- Exclude `social-preview.png` from the Marketplace package

## [0.0.31] - 2026-08-31

### Added

- Status Bar click can open Quick settings or Full settings

### Changed

- Activity Bar coloring is off by default when the activity bar is on the top or bottom, and on when it is on the side

## [0.0.3] - 2026-08-30

### Changed

- TypeScript 7, pnpm 12.1, and VS Code 1.134 toolchain baseline

## [0.0.2] - 2026-08-30

### Changed

- Simplified packaging docs and assets
- Removed unused helpers and duplicate media files

## [0.0.1] - 2026-08-30

### Added

- Per-workspace chrome coloring, settings panel, Status Bar identity, stepped tones, folder color, and Marketplace assets
