# Workspace interface

The browser client and both Apple clients in self-hosted mode load this interface from the owner's server. Native Cloud screens use SwiftUI.

The web client uses an allowlisted snapshot of Cloud’s React controls, theme system, icons, navigation classes, task columns, Factory graph styling and Imagine heading. The dashboard, owner controls, board, step editor and run views use local data. There is no automatic sync. A Cloud maintainer can compare with the corresponding Cloud frontend directory using `python3 packages/ui/import-cloud.py /path/to/frontend --check`. Review every import diff before publication. No Cloud checkout is needed to build or run the workspace.

From the repository root with Node 24, run `npm ci --ignore-scripts`, `npm run build` and `npm test`. To exercise desktop and phone layouts using an installed Playwright and Chromium, run `node qualification/browser-shell.mjs` and `node qualification/browser-operations.mjs`. Set SAT_PLAYWRIGHT_MODULE to the local Playwright entry point and SAT_CHROME_PATH to the browser executable when using separate installations. These tests use disposable local workspaces and do not charge a provider account.

## Keeping the workspace aligned

The allowlist also includes task navigation, date handling, progressive form panels, the Factory heading and layout, and presentation fragments for Tasks, Calendar, Workflows, Chat and Artifacts. The importer moves inline animation rules to the local stylesheet and places the date picker inside the native dialog. Those adjustments preserve the workspace content security policy and modal keyboard access. Use the matching Cloud frontend root, including its public logo, when checking the snapshot.

Run `npm run qualify:local` to check desktop and phone navigation, collection views, the agent handoff during setup, saved task relationships, document controls and sandboxed Build links. Browser provider responses are fixtures. This is a regression suite, not a pixel comparison against a signed-in Cloud workspace.

Local projects group tasks. A task can have one assignee and one factory. Assignment and ticket status are manual. Factory runs consume the explicit brief. The Artifacts collection includes all local documents and the 50 most recent completed Build and Imagine outputs. Only text documents support the workspace publication, favorite and archive actions. The advanced editor is under Settings → Work & automations.
