# Security policy

## Supported version

Security fixes target the latest published Color My Workspaces version.

Version: 0.1.4

## Report privately

Use a [private GitHub security advisory](https://github.com/gvastethecreator/vscode-color-my-workspaces/security/advisories/new). Do not publish exploit details in a public issue.

Include the affected version, VS Code version, reproduction, impact, and any workspace/settings preconditions. Do not include real secrets or private workspace contents.

## Product boundary

Color My Workspaces has no telemetry, account or cloud service. It makes no network requests, reads no document contents, scans no workspace files and executes no workspace code, binaries, tasks or shell commands.

- The local Color My Workspaces output channel records the failed operation and a recognized error code or category. It omits error messages, stack traces, file paths, settings, environment values and clipboard contents.
- The extension stores named favorites in the current profile's extension storage and color ownership in local workspace state. It updates workspace colors and writes preferences in the selected scope.
- Only the explicit Copy color action writes a hex value to the clipboard.
- The only external link opens the allowlisted HTTPS repository support URL.

The settings panel uses exact runtime message validation, a cryptographic nonce, a default-deny CSP and bundled local assets. Its only allowed command link, `workspaceColor.reapply`, asks for confirmation before replacing external changes.

Restricted Mode is supported because no workspace code is read or executed.

## Dependency policy

The extension runtime has no production dependencies. Development dependencies are locked with pnpm. CI runs an audit of the full dependency tree, package inspection, and an isolated installed-VSIX smoke test.
