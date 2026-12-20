# Cloudflare Pages deployment

Use the Git integration for ongoing releases. The static website contains the extension download, connection controls, a standalone demo and setup documentation. The build never needs a JARVIS PIN, API token, Cloudflare account ID or provider credential.

## Link GitHub

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages). Select **Create application**, continue to **Pages** and choose **Import an existing Git repository**.
2. Select GitHub. If prompted, install or authorize the Cloudflare GitHub app for **lknzmzd/LKNZMZD-JARVIS-CONNECT**. Limit access to the selected repository.
3. Choose that repository and begin setup. Enter these values.

| Setting | Value |
| --- | --- |
| Project name | `lknzmzd-jarvis-connect` |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank |
| Build command | `npm run build:site` |
| Build output directory | `dist/site` |
| Runtime | Node 24, pinned in .node-version |
| Variables, secrets, database, functions | None |

4. Choose **Save and deploy**. Inspect the first production build and open the actual address Cloudflare assigned. The intended URL is `https://lknzmzd-jarvis-connect.pages.dev`. Do not assume a hostname is active until it has been checked.
5. Cloudflare automatically builds subsequent pushes to main when the Git integration and production deployments are enabled. Verify the Cloudflare build for each release. The GitHub Actions workflow tests the build separately.

## Check the result

- Confirm the homepage, /cloudflare, /demo and the Chrome download work. Download the ZIP, extract it and select the extension folder in chrome://extensions with Developer mode enabled.
- Check the unpacked ID is `ilkolnpflbbafmflblcpelihdflcigid`. Open the site and click each connection button. Confirm the Chrome side panel opens the expected view or provides a toolbar-click prompt. Launching a view alone must never transmit page content or write data.
- Run a local-reader explanation and check no provider request was made. Test local and cloud connections only with an authorized account and sample text. Review project writes in the destination apps.
- Confirm the response carries the policy from web/_headers, that an unknown address yields a 404 and the website contains no credentials.
- If the build fails, check Node 24, normal npm dependency installation including development dependencies, and the exact output path. Never publish the repository root or all of dist.

## Production domains

The optional custom domain is `jarvis-connect.lknzmzd.com`. Before setting it up, verify domain ownership and inspect existing records. In the Pages project, add the hostname under Custom domains, review the DNS changes and wait for an active certificate. Do not expose the Flask dashboard or Second Brain through a public hostname.

Website requests can only ask the extension to display one of four views. The production addresses in static/manifest.json determine the accepted origins for both the website and extension. Keep exact HTTPS origins under your control. If Cloudflare assigns a different project hostname, change the match patterns, test expectations and docs, rebuild, and reinstall the new extension. The first entry is the extension's outbound website link. Remove domains that you no longer control before retiring projects. Never permit the entire pages.dev domain. Previews and file copies intentionally offer manual setup.

The public key in the manifest stabilizes the unpacked build ID. No private signing key is needed. When publishing to the Chrome Web Store use the public key for the store item and update the ID checks, rebuild and retest both components.

## Alternative upload and rollback

The Cloudflare ZIP includes only deployable files. To create a separate Direct Upload project, upload that ZIP from the Pages dashboard. Direct Upload projects cannot be converted to Git-integrated projects. For the main project, start with Git integration.

To roll back, select a previously successful production deployment in the Cloudflare dashboard and choose rollback. Revert the corresponding Git change before deploying again. Reload a matching unpacked extension if needed. No service credentials are stored in the repository or deployment.

[Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Build environment](https://developers.cloudflare.com/pages/configuration/build-image/) · [Headers](https://developers.cloudflare.com/pages/configuration/headers/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
