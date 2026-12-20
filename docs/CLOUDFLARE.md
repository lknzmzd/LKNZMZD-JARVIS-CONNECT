# Cloudflare Workers deployment

This repository deploys the static JARVIS Connect website as a Cloudflare Worker with Static Assets. Use **Workers Builds** (not the older Pages setup) so GitHub pushes build and deploy the Worker automatically.

## Exact project settings

| Cloudflare field | Enter this |
| --- | --- |
| Worker name | `lknzmzd-jarvis-connect` |
| Git account | Your GitHub account that owns the repository |
| Git repository | `lknzmzd/LKNZMZD-JARVIS-CONNECT` |
| Production branch | `main` |
| Root directory | Leave blank (repository root) |
| Build command | `npm run build:site` |
| Deploy command | `npm run deploy` |
| Preview command | `npx wrangler@4.102.0 deploy` only if you explicitly enable preview builds; otherwise leave the default |
| Build environment | Node.js 24 |
| Framework preset | None / Other |
| Build variables | None |
| Runtime variables and secrets | None |
| Bindings | None |

The repository includes `wrangler.jsonc`. It sets the Worker name, compatibility date and static asset directory. The Worker serves `dist/site`; the build creates that directory and the Chrome download package. The build command performs type checks, builds the site and extension, runs unit tests and packages the release. The deploy command then publishes the generated static assets using the Wrangler version pinned in the command.

## Connect GitHub

1. Open [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. Choose **Create application** → **Workers** → **Connect to Git** (the wording may vary slightly).
3. Authorize the Cloudflare GitHub app for the single repository `lknzmzd/LKNZMZD-JARVIS-CONNECT`.
4. Select `main` as the production branch.
5. Enter the exact settings above. The Worker name must match `name` in `wrangler.jsonc`.
6. Choose **Save and Deploy**. Check the build log and open the `workers.dev` URL Cloudflare assigns. Do not assume the generated subdomain; copy the actual URL from the dashboard.
7. Pushes to `main` will trigger production builds. Pull-request previews are optional.

## Which domain should I use?

**Recommended public address: `https://jarvis-connect.lknzmzd.com`**

Use this as the permanent website address if the `lknzmzd.com` zone is active in your Cloudflare account and you control the hostname. It is short, branded and independent of the Worker account subdomain.

First deploy and test the assigned `workers.dev` address. Then in the Worker dashboard open **Settings → Domains & Routes → Add → Custom Domain** and enter:

`jarvis-connect.lknzmzd.com`

Cloudflare will configure the DNS record and certificate if the zone is managed by Cloudflare. Wait until the custom domain is active and verify the site loads over HTTPS. Do not create a conflicting DNS record manually. Do not expose the JARVIS dashboard or Second Brain local services on a public hostname.

The extension manifest already allows the exact custom origin and the former Pages origin. The custom domain is the intended production website origin. Do not add a wildcard such as `*.workers.dev` to `externally_connectable`.

If you do not own or manage `lknzmzd.com` in this Cloudflare account, use the actual `workers.dev` hostname Cloudflare assigns, then update `static/manifest.json` with that exact HTTPS origin, rebuild, and reinstall the matching extension ZIP. Do not guess the account subdomain.

## Build and deploy commands

For Cloudflare Workers Builds:

- **Build command:** `npm run build:site`
- **Deploy command:** `npm run deploy`
- **Equivalent direct deploy:** `npx wrangler@4.102.0 deploy`

For a local manual deployment, run:

```sh
npm ci
npm run build:site
npm run deploy
```

The first deploy may ask you to authenticate Wrangler if you are deploying from your own computer. In Workers Builds, Cloudflare supplies deployment authentication. Do not put an API token in the repository or website.

## Required repository settings

- Keep the root directory blank.
- Use Node.js 24.
- Do not set a Pages output directory in the Workers project.
- Do not add a Cloudflare API token as a plain build variable. Let Workers Builds create its deployment token, or use a properly scoped secret if your organization requires a manually managed token.
- Do not configure KV, D1, R2, Durable Objects, environment variables or secrets; this is a static website and does not need them.
- Keep `wrangler.jsonc` in the repository root.
- Keep the production branch as `main`.

## Verify after deployment

1. Open the custom domain and confirm the homepage renders.
2. Open `/cloudflare.html`, `/demo.html` and the Chrome ZIP download.
3. Check that the response includes the security headers configured in `web/_headers`.
4. In the same Chrome profile where the extension is installed, click each website connection button. It should request the matching panel view or show the manual toolbar fallback.
5. Test the local reader with sample text. No model request should happen just by opening the website or clicking a connection button.
6. Confirm the local JARVIS dashboard remains on `127.0.0.1:5000` and Second Brain remains on `127.0.0.1:8081`.

## Rollback

In Workers & Pages, open the Worker deployment history and roll back to the last known-good version. Revert the corresponding Git change before the next production push. If the Chrome package changed, reinstall the matching release.

## Official Cloudflare references

- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
- [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
