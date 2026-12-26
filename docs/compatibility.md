# Compatibility

Version: 0.1.2 (release candidate)
Minimum VS Code: 1.134.0

## Supported environments

| Environment | Declaration | Reason |
| --- | --- | --- |
| Desktop Node extension host | Supported | Bundled CommonJS `main`; VS Code configuration, window, webview, and status APIs |
| Web extension host | Unsupported | No `browser` entry; Node crypto is used by the panel host |
| Virtual Workspaces | Supported | Identity uses URI scheme/authority/path; no direct workspace filesystem access |
| Untrusted Workspaces | Supported | No workspace code, files, tasks, binaries, or shells are read/executed |
| Remote Development | Supported | `extensionKind: ["ui"]`; remote URI identity remains distinct |
| Empty window | Limited by design | Status item hidden; commands explain that a workspace is required |
| Windows/macOS/Linux | Supported | No platform-specific runtime dependency |
| High Contrast | Supported | Chrome values are restored/suspended; text/icon controls remain |
| Modern UI | Best effort | Experimental upstream setting, detected separately from engine support |

## Shell matrix

| Surface/state | Contract |
| --- | --- |
| Activity Bar left/right/top/bottom | Both key families are generated when enabled; without an override, Modern UI top/bottom defaults off and side/classic layouts default on |
| Command center enabled/hidden | Keys remain safe when the UI is hidden; no command-center assumption |
| Native/custom title bar | VS Code decides which declared title keys are visible |
| Modern UI on | Title/activity/status borders omitted; limitations shown |
| Modern UI off | Each selected surface receives its own keys |
| Modern UI setting absent | Detector reports unknown; no automatic setting write |
| Light/dark theme | Generated foreground uses measured contrast |
| High Contrast/High Contrast Light | Desired chrome set is empty; intact baselines restored until normal theme returns |

## Identity matrix

Automated tests cover:

- saved workspace URI precedence;
- sorted multi-root URI order;
- equal basenames in different paths;
- Windows file drive/path case;
- remote scheme, authority, and case-sensitive path;
- length-prefixed folder identities;
- explicit identity override;
- empty/untitled windows;
- 0.0.x legacy folder/workspace identity;
- stored identity rebinding without ownership loss.
