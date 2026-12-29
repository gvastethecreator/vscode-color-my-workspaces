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

Publish to Marketplace and Open VSX. A push to `main` runs CI. Start **Actions → Release** on `main` for an approved candidate.

| Input | What runs |
| --- | --- |
| `artifact-only` (default) | Build and test the VSIX. Download `color-my-workspaces-candidate` and check its SHA-256 before approval. |
| `github-release` | After approval, use the candidate for this commit or build if none exists. Create the GitHub release once and sync the stores in the same job. |
| `sync-stores` | Download the existing GitHub release and publish only missing versions. |
| `verify-stores` | Compare each public VSIX with the GitHub download. No uploads. |
| `verify-access` | Verify the same downloads and exchange the GitHub identity with each store. No uploads. |

Publishing a stable GitHub release from a draft also triggers the sync. Attach the original VSIX, its `.sha256` file and `release-artifact.json` before publishing. The `vX.Y.Z` tag must point to the candidate commit on `main`. A draft or prerelease does not publish to stores.

A matching version is a successful no-op. A different checksum, an unknown listing or a registry error fails the job. Resolve the cause before running `sync-stores`. Never move a tag or replace published files.

### Trusted publishing

Register `gvastethecreator` as the GitHub owner, `vscode-color-my-workspaces` as the repository, `release.yml` as the workflow and `github-release` as the environment in [Marketplace → Trusted Publishing](https://marketplace.visualstudio.com/manage/publishers/gvastethecreator). In [Open VSX → Trusted Publishers](https://open-vsx.org/user-settings/trusted-publishers), select GitHub Actions and use the same fields with namespace `gvastethecreator` and extension `color-my-workspaces`.

Limit the `github-release` environment to the `main` branch and `v*.*.*` release tags. Run `verify-access` after setup. The workflow uses short-lived OIDC credentials. It needs no personal tokens.

A new release requires a dated changelog. Windows supplies Segoe UI for the deterministic media check.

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
