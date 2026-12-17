# Synetica Digital Core

## Source of truth

The original checkout and GitHub main matched at de2f3f460d63da317ba991c9ac71a371cf781b95.
The brief spelled the name Syentica. The repository, artwork, company metadata,
canonical URL and email use Synetica. The accessible public snapshot of synetica.us
described an older managed services site. The current repository puts the games first.
The original can be inspected with `git show de2f3f4:index.html`. Keep work on a
feature branch. Main automatically publishes.

The site has two HTML documents, four fragment destinations and four legacy
redirects. The external games remain separate applications. The contact form
posts to the existing Worker with a honeypot. Its Cloudflare email binding and
Resend fallback are unchanged. There is no site login, analytics script or sitemap
in the baseline. Keep the server code and all configuration outside public assets.

## Development

Use Node 22 or later and npm. Run from the repository root.

```sh
npm ci
npm run build
npm test
npm run dev
```

Wrangler executes the public file copy on startup. Rebuild core.js after editing
src/core.js or src/network.js. Commit the generated module and models. For any new
public paths, update src/assets.mjs. Its output directory dist/public is regenerated.
Use `npx wrangler deploy --dry-run --outdir dist/worker` for a local package check.
Never put secrets in public folders. To inspect the contact flow, run the Node tests
with fake recipients and a stub email service. Avoid production form submissions.

## Art and movement

The three-node symbol is modeled from the existing logo. The master uses named
collections and material batches to reduce draw calls. Use Blender 5.3.1, Python
and Pillow. These commands overwrite generated files, so commit hand edits first.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/scripts/core.py
blender -b blender/source/Synetica.blend --python-exit-code 1 -P blender/scripts/motion.py
python3 blender/scripts/web.py
npm run build
```

The first script saves the beveled master, renders the full view and empty chamber
in Cycles, and exports just the unmodified moving meshes. The second adds keyframes
to the master. The GLB uses browser-controlled transforms, separate from the Blender
timeline. The web scene expects Rotor0, Rotor1, Rotor2 and Processor prefixes.
Preserve the model origin when editing. src/mark.js places the GLB in the IT hub.
Its orthographic camera matches the original SVG coordinates. The Daily 6 texture
comes from node-daily6.webp and the SHLOB face pairs the local font with shlob-crest.png. Copy club-512.png and playoff-puck.webp from Playoff-Fantasy/client/public as shlob-crest.png and shlob-playoffs.webp when refreshing the artwork.

Styles use the original local Atkinson font, system monospace, cyan for action
and violet for secondary illumination. Shared classes include wrap, tag, button,
secondary, lead and rail. Keep native details/summary elements in service order.
Each is the keyboard equivalent of one projected node. The model, network and
shader visualize services without consuming live operational data. The shared
canvas moves between hero and services. Reduced motion and data saver can use
the original linked SVG without loading the 3D module.

## Validation and remaining work

An offline clean install, frontend bundle, Worker dry run (35 public files),
seven Node checks and Cycles preview inspection succeeded in this workspace.
The negative email test intentionally triggers a Worker error log. Tests cover
method handling, missing fields, honeypot, mock delivery, HTML escaping, failure,
asset references, redirects, Three.js parsing and a projected network selection.

The sandbox denied socket operations. Wrangler dev failed during interface
enumeration and Brave, Firefox and Qt WebEngine could not start. Browser captures,
device and assistive technology tests, GPU and memory profiling, Lighthouse, real
email delivery and production integration remain unverified. No scores are claimed.
The hero responds to pointer movement and keyboard focus. The games retain their own imagery and
contact remains HTML. There is no full facility flythrough or separate hardware tour.

For browser QA on a machine with browser support, use a disposable checkout with
the original Git history and run the following after building.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node src/capture.mjs
```

The script intercepts browser requests locally and compares both HTML pages at
nine viewport sizes using Git for the baseline. Review docs/screens for clipping,
contrast, focus, camera and image placement. Also test the form with mocked responses,
reduced motion, WebGL disabled, context loss, tab suspension, keyboard-only navigation,
portrait and landscape on hardware, and check frame times before approving release.
