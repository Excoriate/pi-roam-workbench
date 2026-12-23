# Work on the plugin

Use Node 26.15.1, npm and Just at the repository root. The browser test
needs Chromium. On Linux, install the Playwright system libraries if your
machine lacks them. The first install downloads development dependencies
and the headless browser.

```sh
just install
just ci
```

With npm alone, run the same steps in order.

```sh
npm ci --ignore-scripts
npm exec -- playwright install chromium --only-shell
npm run check
npm test
node demo/render.mjs --check
node site/build.mjs
node site/check.mjs
```

A successful run checks formatting, types, Roam plugin metadata, Node tests
and a rendered example. The example uses the actual player with a translation
adapter and a synthetic reply. It cannot verify the host's composer or model.
Run `just demo` with ImageMagick 7 on your path to rebuild the GIF.

For an in-app check, use a separate test Pi. With its server running, use
**Plugins → Add plugin** and supply the absolute path to this checkout.
Never install a second copy with the same plugin name. After editing,
review all pending sources before **Apply**. Remove the folder source
from your test Pi when done.

Keep `plugin.json`, `package.json` and the changelog version together.
Use `npm install --package-lock-only --ignore-scripts` for intentional
dependency updates, inspect the lockfile and reinstall from it. The
development SDK pins an older semver dependency. Keep the patch override
until the SDK supplies a patched release.

## Work on the website

Run `just site` after `just install`. It builds the page in `node_modules/.cache/workbench-site`,
makes the social preview with Chromium and tests it over HTTP at
`/pi-roam-workbench/`. To inspect it locally, run
`python3 -m http.server 8000 --bind 127.0.0.1 --directory node_modules/.cache/workbench-site`
and open `http://127.0.0.1:8000/`. Stop the server with Ctrl+C.

Change the page in `site/index.html` and `site/site.css`. The build takes
the install source and example question from the README and checks the
version against both manifests. The page and GIF use the same player and
[fixed answer](../../demo/answer.md). The site starts with the player open.
The docs come from Markdown. Edit the [guide](../README.md) or its linked
source. Register new pages in `site/docs.mjs` and the route list in
`site/check-guides.mjs`. Search runs locally. The build uses the copy of Marked
in the SDK dependency tree. Verify that import after a lockfile change.

Check the phone layout, keyboard focus, code comparison and preview image.
Pause the request animation, then try the system setting for reduced motion.
Search for a new heading and open the result. With JavaScript off, make
sure the menus, code examples and instructions still work.
See [how publication works](../maintainers/release-process.md#publish-the-website).
