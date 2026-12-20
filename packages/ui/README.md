# Workspace interface

The browser client and both Apple clients in self-hosted mode load this interface from the owner's server. Native Cloud screens use SwiftUI.

Cloud owns the shared visual components. This package takes an allowlisted snapshot for offline installations. The local adapters map owner operations and supported actions onto those views. No Cloud checkout, hosted account or remote logo service is required to build or run an installation.

## Checking alignment

Install the locked dependencies with `npm ci --ignore-scripts` using Node 24. A maintainer with the matching Cloud frontend tree can run `python3 packages/ui/import-cloud.py /path/to/frontend --check` to compare every registered snapshot. Use the same command without `--check` in a clean checkout to refresh the snapshots. Review every diff before publication. Keep hosted endpoints, customer data and provider credentials out of the snapshots. The importer needs the frontend's src, lib and public/brand folders. Connector artwork is pinned locally, so review brand asset changes when updating the catalog.

The importer covers the sidebar and account controls, design system, task views and editor, agents and teams, Factory overview, artifacts, automation templates, Skills, connector marks and composer presentation. Local account settings expose Models and Advanced. Open Owner → Settings → Advanced for appearance, navigation preferences and the advanced operations editor.

Local tasks can have multiple assignees and factories. Older clients keep a primary link. Teams organize local agents. Task assignment, approval and progress are manual. Automation presets open drafts for review. Scheduled jobs use local intervals and require a saved operation and confirmation. Workflow drafts stop before unsupported conditional branches and approval steps. The library shows saved documents plus up to 50 recent completed Build and Imagine outputs. Publication, favorite and archive actions apply to documents.

## Browser checks

Run `npm run qualify:local` with Playwright and Chromium installed. For separate installs, set SAT_PLAYWRIGHT_MODULE to the Playwright entry point and SAT_CHROME_PATH to the executable. The suite exercises the local server, desktop and phone layouts, account menu, agent controls, task persistence, blocked template activation, logo decoding and sandboxed previews. Provider responses use fixtures. Run `node qualification/browser-setup.mjs` and `node qualification/browser-plan.mjs` separately for setup and simulated subscription checks. Visual comparisons with signed-in Cloud workspaces remain a separate release check.
