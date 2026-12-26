# Publishing and rollback

Extension id: `gvastethecreator.color-my-workspaces`.

Publish only through the **Release** workflow from a commit on `main`. A VSIX uploaded from uncommitted or unpushed sources leaves the registry ahead of the repository, as happened with 0.1.2.

Publishing is an operator action. Building or verifying a VSIX does not authorize tagging, pushing, publishing, deprecating, or unpublishing.

The **Release** workflow starts from **Actions → Release → Run workflow**. Default input `artifact-only` does not publish. A tag push does not publish.

## Release candidate

1. Set `package.json` to the intended SemVer.
2. Replace `[version] - Unreleased` in `CHANGELOG.md` with the release date.
3. Update the version in `docs/compatibility.md` and `SECURITY.md`, the command and settings reference in `docs/development.md`, and the screenshot.
4. Run:

```powershell
pnpm install --frozen-lockfile
pnpm test
pnpm run check-types
pnpm run check:release
pnpm run check:media
pnpm run check:performance
pnpm run test:integration
pnpm run test:vsix
```

5. Run the minimum and Insiders Extension Host lanes locally when available:

```powershell
$env:VSCODE_TEST_VERSION = "1.134.0"
pnpm run test:integration
$env:VSCODE_TEST_VERSION = "insiders"
pnpm run test:integration
Remove-Item Env:VSCODE_TEST_VERSION
```

6. Review `git diff`, the VSIX file list, and the launch checklist.
7. Obtain explicit commit/push/merge/tag/publication approval.

## GitHub Actions

1. Run **Release** with `artifact-only` from `main`.
2. Confirm the uploaded VSIX hash.
3. After approval, run `github-release` first to tag the commit, then `vscode-marketplace` and `open-vsx`.
4. Run one registry at a time.

Environments, limited to `main`:

| Environment | Registry input | Preferred credential | Fallback secret |
| --- | --- | --- | --- |
| `github-release` | `github-release` | `GITHUB_TOKEN` | none |
| `vscode-marketplace` | `vscode-marketplace` | Trusted Publishing (OIDC) | `VSCE_PAT` |
| `open-vsx` | `open-vsx` | Trusted publishing (OIDC) | `OVSX_PAT` |

A non-empty fallback secret takes precedence over OIDC. Delete the secret after trusted publishing works. A registry failure must not republish to the other registry.

### One-time registry setup

VS Code Marketplace ([publisher management](https://marketplace.visualstudio.com/manage) → `gvastethecreator` → Trusted Publishing): repository owner `gvastethecreator`, repository `vscode-color-my-workspaces`, workflow `release.yml`, environment `vscode-marketplace`.

Azure DevOps global PATs, which `VSCE_PAT` uses, [stop working on January 27, 2027](https://devblogs.microsoft.com/devops/retirement-of-global-personal-access-tokens-in-azure-devops/).

Open VSX ([Trusted Publishers](https://open-vsx.org/user-settings/trusted-publishers)): same owner, repository, and workflow, environment `open-vsx`. Registration needs [ownership of the namespace](https://github.com/eclipse-openvsx/openvsx/wiki/Namespace-Access), not only publish access. Until then, store an access token as the `OVSX_PAT` secret of the `open-vsx` environment.

`pnpm run check:release -- --release` runs only when the input is not `artifact-only`. That mode requires a dated changelog entry.

## Local package inspection

Package without a token:

```powershell
pnpm run vsix
pnpm run inspect:vsix
```

Keep tokens out of commands, issues, logs and documentation.

## Post-publish verification

From each registry:

1. Confirm version, README, icon, license and repository links.
2. Install into a clean profile.
3. Open a fresh fixture workspace and confirm activation applies the derived color by default.
4. Apply a folder color.
5. Simulate an external change to a managed key.
6. Clear the color and verify restored, external and unmanaged values.
7. Upgrade a 0.0.x fixture and verify color migration.
8. Upgrade a 0.1.2 profile and apply an existing favorite.
9. Record Windows stable and required platform and remote evidence.
10. Retain the verified VSIX and checksum.

## Rollback

Prefer a forward patch release.

1. Pause both publication environments.
2. Preserve the failing VSIX, logs, version, affected VS Code versions, and reproduction.
3. Restore the previous retained VSIX in a clean profile to confirm the boundary.
4. Add the smallest regression test.
5. Publish a higher patch version with the fix.
6. Deprecate or unpublish only after reviewing registry consequences and obtaining explicit approval.

Never rewrite a public tag or replace bytes under an existing version. Open VSX and Marketplace actions remain independent.
