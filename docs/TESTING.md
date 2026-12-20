# Release checks

## Build verification

The delivered preview passed the TypeScript compiler, 15 Node tests and a Playwright Chromium 141 browser suite. The browser suite opens the offline demo, verifies selection, chat and projects, checks narrow layouts and tests the compiled panel with simulated Chrome APIs and isolated fixture documents. It invokes the serialized capture and dashboard functions in those documents. Requests for both model modes and project writes are recorded by test doubles. These tests use no real operator, provider or private note.

The local headless shell lacks unpacked extension support. The GitHub workflow includes a separate full Chromium smoke test. Verify its status for the current commit. Complete the manual checks below for toolbar activation, the native permission prompt and the live backend before a public release.

## Automated checks

| Command | Scope |
| --- | --- |
| npm run check | Strict TypeScript checks |
| npm run build | Bundle the extension worker, panel, fonts, notices and self-contained demo |
| npm test | Permission scope, capture guards, masking, passage boundaries, task payloads, prompt limits, model results, operator changes, retries, note requests and one-shot context menu |
| npm run test:browser | Real browser DOM, fixture dashboard, simulated browser extension API, mock project requests, responsive demo and network isolation |
| npm run test:site | Website at six widths, connection buttons and fallback, packaged ZIP, hosted demo and HTTP policy |
| npm run test:extension | Full Chromium loads the unpacked package, waits for the worker, opens the extension panel URL and checks startup permissions, settings and projects |
| npm run package | Check types, build, run unit tests, package and compare ZIP contents to the inputs |

Set CHROME_BIN only to override the local executable. Use a full Chromium build for the unpacked test. The browser tests do not connect to your services.

## Manual acceptance

1. Load the Chrome archive unpacked with a fresh Chrome profile. Confirm the worker starts without errors. Confirm no loopback grant exists before linking.
2. On a regular site, click the toolbar button. Confirm that no page data appears until you request it. Select a passage, trigger the context menu and verify only that passage appears. Cancel without sending.
3. Try a form, hidden content and a cross-tab switch. Confirm sensitive fields stay out and pending page attachments clear. Check that long pages show a passage selector and the exact prompt for the selected range.
4. Use a disposable JARVIS operator on a trusted local install. Verify sign-in, model list and local answer. Reload the dashboard and check the stale link fails. Switch operator and verify no stale send succeeds.
5. Where cloud use is authorized, test with public sample text. Cancel a cloud review and observe no inference request. Approve once and confirm exactly one single-pass request. Check that a provider failure does not trigger a retry or local fallback.
6. Connect a scratch Second Brain instance. Read one note and verify attaching it does not transmit it to JARVIS. Confirm one note save and one JARVIS reminder. Check each destination directly. Simulate a network failure and verify the UI warns before a possible duplicate save.
7. Revoke local access, close the panel, reopen it and confirm that no chat, model, second project credential or stale local grant is reused.

Review all permissions, provider disclosures, service retention policies and actual behavior before any public listing.

8. Check the deployed website on the production hostname. Click each of the four launch buttons, including from a fresh window with no panel open. Allow for a toolbar click. Check that the right view opens and no service requests start automatically. Test the fallback in a profile without the extension.
