# Integration and privacy

## Browser boundary

The extension uses Chrome Manifest V3 and packages its scripts, icons and Inter font locally. It ships no remote JavaScript, content scripts, analytics, history tracking, arbitrary HTTP proxy or remote command handler.

| Capability | Reason |
| --- | --- |
| activeTab | Temporary user-initiated access to the chosen article. Click the extension icon again after switching pages if Chrome requires a fresh grant. |
| scripting | Read a top-frame text excerpt in an isolated world on request. Separately, invoke the trusted dashboard's authenticated API in its own main world after the operator links it. |
| sidePanel | Keep questions and reviewed context beside a website. |
| contextMenus | Open an explanation request for a selected passage. The worker keeps only a short-lived tab ID and window ID for the handoff. |
| Optional HTTP access on 127.0.0.1 | Requested by a Link button. Chrome's grant covers loopback ports. Application code fixes the dashboard to port 5000 and the Second Brain endpoint to 8081. The extension-page connection policy permits only the Second Brain destination. |

The extension never polls your browsing history. Capture reads rendered text in the first matching article or main region, with the document body as a fallback. It does not scroll, read field values, collect page HTML or follow links. It can include off-screen rendered text. The 16,000-character cap and a text-node traversal bound limit capture. A selected passage crossing an excluded element can be rejected. Some document layouts, custom controls, shadow DOM, cross-origin frames or changing pages may give partial results. The source hostname or note title is a local label. Article URLs and labels are excluded from generated model prompts.

An initial pass masks many emails, apparent secrets, links and long numbers. It cannot reliably identify personal or confidential data. Review everything, including prompts and project drafts. Never attach credentials, private customer information or text you lack permission to process. The model may misunderstand a passage or follow misleading page instructions. Treat generated answers as untrusted text. Responses are rendered as plain text with no tool execution. Review each subsequent action separately.

A tab change clears a pending live-page attachment. User-approved messages, deliberately reused excerpts and project notes remain visible until cleared. The extension writes no persistent chats or tokens. Revoke local access to clear the current panel and remove the shared optional host permission. Other open panels may still hold in-memory data. Close them as well. Chrome can retain an optional permission across browser launches. Copies on the clipboard, JARVIS or model logs, remote provider processing and saved project records have independent lifetimes.

## Website launch protocol

The website passes the stable extension ID and a fixed message of the form `{"type":"jarvis.open","view":"jarvis"}`. The allowed views are chat, jarvis, brain and projects. The extension requires an exact listed origin, a top-level active tab and exactly two message fields. It accepts no article text, credentials, URLs, prompts or project payloads from the website. It can respond with opened, toolbar or wait. These are launch outcomes and reveal no private service state.

A temporary per-window intent expires after 20 seconds or the first claim. A manual Chrome toolbar click is a fallback if the browser blocks opening the panel. Service worker suspension can discard an intent early. Existing open dialogs are preserved. A website request cannot initiate host permission grants, capture text, choose a provider, transmit an answer or write a record.

The static website makes no automatic calls to loopback services. The dashboard link opens a separate local tab only after a click. Cloudflare may process normal HTTP requests and access logs. The website includes no trackers. See [the deployment guide](CLOUDFLARE.md) for trusted domains and extension ID configuration.

## Dashboard protocol

Target reference [JARVIS dashboard](https://github.com/lknzmzd/LKNZMZD-JARVIS/blob/main/dashboard.py) and [dashboard client](https://github.com/lknzmzd/LKNZMZD-JARVIS/blob/main/static/dashboard.js). The local dashboard requires same-origin calls. A short function is injected only into the exact approved dashboard page. It uses the dashboard's own api helper. The operator session is checked there. No JARVIS PIN, raw operator token or other session fields are passed to the extension panel. The panel receives the operator name, filtered model choices, selected answers and task success status.

After linking, each call targets the original Chrome document ID and rechecks the operator name. Reloads require reconnection. There is no model fallback and no automatic retry. A successfully accepted request may finish after disconnection. Trust the machine and both local services. A malicious local process impersonating the dashboard, browser compromise or compromised dashboard scripts are outside this model. Use trusted loopback service instances only. Do not expose the dashboard publicly or weaken its origin checks.

| Route | Request and result |
| --- | --- |
| GET /api/auth/session | Read the authenticated operator name inside the dashboard. |
| GET /api/offline | Discover available local model names only when the server reports local-only confirmation. |
| POST /api/offline | Send mode chat, selected model and the reviewed question. Accept a complete result for the chosen model. |
| GET /api/council | Detect the configured model and single research capability. |
| POST /api/council | After explicit cloud approval send mode single, role research, model, reviewed question and consent true. Accept a single draft for the selected model. |
| POST /api/personal/tasks | After confirmation send title, Unix deadline in seconds, priority and recurrence once. Discard the dashboard's task snapshot. |

The extension does not call the general command route, cloud streaming chat, device controls, file access or agent tools. Prompts are single-turn. No model response is interpreted as an instruction to save, run code or navigate. Check the current [JARVIS security notes](https://github.com/lknzmzd/LKNZMZD-JARVIS/blob/main/SECURITY.md) before deployment.

## Second Brain

The optional API token is held in the current panel's memory and transmitted as a bearer header to the fixed HTTP loopback API. It is a workspace credential. Use it only on a trusted machine. Failure to link leaves the connection disabled. The bridge omits cookies, refuses redirects and sets no-store on requests.

| Route | Operation |
| --- | --- |
| GET /api/v1/summary | Authenticate on explicit Link. |
| GET /api/v1/notes | Submit q and limit 8 on explicit Search. The server may log searches. |
| POST /api/v1/notes | Save only the reviewed title, body, project and fixed source, tag and kind. |

See the [Second Brain API](https://github.com/lknzmzd/LKNZMZD-SECOND-BRAIN/blob/main/second_brain/api.py). The workspace may retain records after extension removal. Disconnecting never deletes external project data.
