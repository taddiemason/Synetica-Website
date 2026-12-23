# Synetica website

The site at [synetica.us](https://synetica.us). It presents Synetica Ltd as the maker of
Daily 6 and SHLOB Fantasy Sports, with IT services second. Plain HTML, CSS and
JavaScript with a lazy-loaded Three.js enhancement, served by a Cloudflare Worker.

| File | What it does |
| --- | --- |
| `index.html`, `404.html` | The pages |
| `styles.css`, `script.js` | Styles, and the contact form |
| `fonts/`, `images/` | Self-hosted font (the CSP blocks other origins) and images |
| `worker.js` | `POST /api/contact`; everything else goes to static assets |
| `lib/email.js` | Contact email template and sending |
| `_headers`, `_redirects` | Security and cache headers, and redirects from removed pages |
| `src/assets.mjs` | Copies the public files to `dist/public` for Wrangler |

After changing `styles.css` or `script.js`, bump the `?v=` in the HTML: both are cached
for a day. `lib/email.js` has its own copy of the palette because HTML email needs inline
styles.

## Running and deploying

```bash
npm ci
npm run build
npm test
npm run dev
```

See [Digital Core](docs/digital-core.md) for modeling, QA and maintenance.

**Pushing to `main` deploys to production** through Cloudflare Workers Builds. If the
branch is renamed, update it under Workers & Pages → synetica-website → Settings →
Builds, or deploys stop silently.

## Email Setup

Forms send through [Cloudflare Email Service](https://developers.cloudflare.com/email-service/)
via the `send_email` binding — no API keys in the codebase.

`synetica.us` receives mail on Microsoft 365, and Email Sending does **not**
interfere with that: it provisions SPF, DKIM, and bounce-handling MX records
under `cf-bounce.synetica.us`, leaving the apex `MX`, SPF, and
`selector1`/`selector2._domainkey` records for M365 untouched. SPF is evaluated
against the `cf-bounce` Return-Path, and DMARC passes via DKIM alignment.

### One-time domain onboarding

```bash
npx wrangler email sending enable synetica.us
npx wrangler email sending dns get synetica.us   # verify records landed
```

⚠️ Onboarding overwrites `_dmarc.synetica.us` with `v=DMARC1; p=reject;`.
Restore the existing policy immediately afterward so DMARC reports keep flowing
and M365 mail isn't hard-rejected before alignment is confirmed:

```
v=DMARC1; p=none; rua=mailto:1599970809bc49df9f2376a9238c6baf@dmarc-reports.cloudflare.net
```

Tighten to `p=quarantine; pct=25` and then `p=reject` only once DMARC reports
show both M365 and Cloudflare passing.

Also trim the stale MailChannels include from the apex SPF record (left over
from an earlier setup, and a wasted lookup against SPF's 10-lookup limit):

```
v=spf1 include:spf.protection.outlook.com -all
```

### Verifying

After deploying, submit the contact form and confirm the mail lands in the
`info@synetica.us` **Inbox** (not Junk) with `dkim=pass` and `dmarc=pass` in
the `Authentication-Results` header. Then:

1. Delete `sendViaResend()` from `lib/email.js`
2. `npx wrangler secret delete RESEND_API_KEY`

Until that's done, sends fall back to Resend automatically if the Cloudflare
binding rejects them, so form submissions are never silently dropped.

## Studio pages and model

Edit the main content for `/daily-6`, `/shlob` and `/it-services` in `pages/`. The asset build wraps these sections in the homepage navigation, metadata and legal footer. Run `npm run build` after changing the Three.js source and before running `npm test`.

Run `blender -b -t 6 -P blender/scripts/stack.py` from the project root to rebuild the transparent WebP poster and the interactive stack. Keep the Base, Board and Crown mesh prefixes for the layer controls. The chip loads automatically. Run `blender -b -t 6 -P blender/scripts/stack.py -- --angles` to regenerate its 24 horizontal fallback views for slow connections, data saving and devices without WebGL. The product map keeps the same chip in view.

For a standalone local preview, run `npm run build && node src/preview.mjs` and open `dist/preview/index.html`. Keep the preview folder together. Contact delivery is disabled in this copy.
