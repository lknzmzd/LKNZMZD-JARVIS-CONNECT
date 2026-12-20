# LKNZMZD JARVIS Connect

**Chrome side panel · 0.3.0 · development preview**

Review text from the active page, ask JARVIS a question and choose whether to save the answer as a note or create a reminder. The extension ships without accounts, service credentials or a background page reader.

## Website and connection buttons

[Deploy to Cloudflare Workers](docs/CLOUDFLARE.md) · [Integration and privacy](docs/INTEGRATION.md) · [Test plan](docs/TESTING.md)

Connect this repository to **Cloudflare Workers Builds** on `main`. Use `npm run build:site` as the build command and `npm run deploy` as the deploy command. The root `wrangler.jsonc` publishes only `dist/site` as static assets. The website has no sign-in page and no server credentials.

**Recommended website domain:** `https://jarvis-connect.lknzmzd.com` (after the custom domain is activated in Cloudflare). The assigned `workers.dev` URL is useful for the first deployment test.

| Website control | What opens in the extension |
| --- | --- |
| Open side panel | Chat |
| Connect JARVIS | Dashboard settings |
| Link Second Brain | Notes connection settings |
| Open projects | Notes and task actions |

A website click requests the view. Chrome may require you to click the extension icon to finish opening it. All credentials, connection grants, answer approvals and saves are handled separately in the panel. Only the exact production origins in the manifest are enabled. Offline copies and preview URLs show manual instructions.

If you used 0.1.0 or 0.2.0, disable the old unpacked copy and load 0.3.0. This release adds the Cloudflare Workers deployment configuration. Keep only one copy active.

## First run

1. Extract the **Chrome.zip** build. Keep the extracted folder in a stable location.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Pin JARVIS Connect.
3. On an ordinary HTTP or HTTPS article, click the toolbar icon. Highlight a sentence and choose **Explain selection** in the panel. You can also right-click the text and choose **Explain selection with JARVIS**.
4. Check the editable excerpt and question. Choose **Run local reader** to try the offline tools. To get model-generated answers, follow the connection steps below.

The separate **Demo.html** opens directly in a browser. Try **Explain selection** on the mint highlight, **Save note**, then **Projects → Find notes**. You can select your own passage, switch articles and try **Task**. The demo uses a small glossary, sentence matching and temporary sample records. Reloading resets it. No model or service receives anything.

## Connect your dashboard

Use the [JARVIS repository](https://github.com/lknzmzd/LKNZMZD-JARVIS) on a trusted machine. This build targets the V11.1 Alpha 1 dashboard API. Complete its normal installation, operator setup and provider configuration first. From the configured JARVIS environment run

```sh
python launcher.py dashboard --host 127.0.0.1 --port 5000
```

Open [the dashboard](http://127.0.0.1:5000/) in the same Chrome window and sign in there. Keep exactly one dashboard tab open. In the extension choose **Connections → Link dashboard** and approve local access. Verify the operator and model. Choose an answer mode. The extension does not ask for your JARVIS PIN or provider keys.

| Mode | What happens |
| --- | --- |
| Local reader | Runs without a model. Finds matching sentences, identifies likely actions and explains a few glossary terms. A selection without a glossary match gets a definition from the text or a clearly labeled excerpt. |
| JARVIS Local | Uses a model available through Offline AI. The total question budget is 1,000 characters, including the instructions. Configure Ollama for local-only use first. JARVIS must also report the operator attestation. |
| JARVIS Cloud | Uses the configured NVIDIA specialist via one Agent Council research request. The total budget is 2,000 characters. Check the model, preview the prompt and approve each transmission. This can incur provider charges. |

For local-only reasoning, disable Ollama's cloud features in the Ollama service, restart it, and verify local-only operation. Only then set `JARVIS_OLLAMA_LOCAL_ONLY=1` in your private JARVIS environment and restart JARVIS. The flag is an operator assertion. The extension cannot verify the model server's networking. See [the dashboard's offline setup](https://github.com/lknzmzd/LKNZMZD-JARVIS/blob/main/docs/releases/v10/V10_25_OFFLINE_INTELLIGENCE.md). The checked dashboard version restricts the model routes to owners and administrators. Tasks can work with an authenticated personal session even when no model is available.

## Asking about a page

- **Summarize page** and **Find next steps** prepare a request for your review. **Explain selection** reads a selection in the top document. The toolbar click opens the panel without reading the article.
- To ask a specific question, use the paperclip to attach a page, selection or note, edit it and choose **Attach to question**. Type your question and press Enter. Shift+Enter inserts a line break.
- For long sources the preview displays the character range and a passage selector. Pick the part that matters and expand **Exact prompt**. The selected model receives one passage per request. A summary covers that passage. To combine details from different sections, edit the excerpt before sending.
- With a connected model you can ask a question without a source. The panel retains up to 20 turns in memory. Previous turns are excluded from each request. **Reuse excerpt** attaches an earlier excerpt explicitly.
- Use the new-chat icon to clear the conversation. Closing the panel discards its in-memory state when Chrome destroys the panel. To end service access explicitly, use **Connections → Revoke local access**, then sign out of JARVIS separately.

## Working with projects

**JARVIS Tasks** uses the linked operator. Choose **Task** beneath an answer or **Projects → Create task**. Review the title, local deadline and priority before creating the one-time reminder. Only those fields and the recurrence are submitted. For desktop notifications, configure the separate JARVIS reminder service.

**Second Brain** uses the [Second Brain 0.3.0 API](https://github.com/lknzmzd/LKNZMZD-SECOND-BRAIN). Start its authenticated service on `127.0.0.1:8081` following its README. Use **Connections → Second Brain API token → Link Second Brain**. Enter the private token directly into the extension. Never put it in a chat message or commit it to source control.

- **Projects → Find notes** runs an explicit literal search. Blank search lists up to eight recent results in the server's order. Pick a note to review and attach. Searching alone never submits a note to a model.
- **Save note** opens an editable draft with the answer, title and project. Check the fields and confirm. The note is tagged `jarvis-connect`. It includes no automatic page URL.
- **Projects → New note** starts a blank note. No automatic task creation, note writes, edits, deletions, scheduling of posts or device actions occur.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Page access blocked | Click the toolbar icon on the specific article. Chrome internal pages, the Web Store, PDF viewers, local files and embedded frames may be unavailable. |
| No usable text | Select a normal paragraph in the top document. Inputs, forms, editors and many hidden elements are skipped. |
| Dashboard unavailable | Use the exact HTTP loopback address, one signed-in dashboard tab in this window and a trusted build exposing its normal api helper. Reconnect after reloading or switching operators. |
| No model in Connections | Check Offline AI, Agent Council, provider configuration, server role and whether the local-only attestation is set. Click **Refresh dashboard**. |
| No cloud result | JARVIS may block sensitive prompts. Inspect the dashboard. Never disable a privacy filter to force the request. |
| Unknown save status | Check the destination before retrying. A request may have completed even if the panel did not receive confirmation. |

## Development

Use Node.js 24 and npm with the included lockfile. The Chrome package is prebuilt and needs no Node installation.

```sh
npm ci
npm run package
npx playwright install chromium
npm run test:browser
npm run test:site
npm run test:extension
```

The package command builds the Chrome extension, website and demos, runs the type checker and unit tests, and writes four release files under `release/`. The GitHub Actions workflow also installs full Chromium for the browser checks. It assumes this source tree is at the repository root. To embed the companion in an existing project, place the source under `extensions/chrome/` and set the workflow working directory and lockfile path accordingly.

Read [Cloudflare Workers deployment](docs/CLOUDFLARE.md), [integration and privacy](docs/INTEGRATION.md) and [release checks](docs/TESTING.md) before distributing. This is a development preview. No Chrome Web Store listing is required for the unpacked build.
