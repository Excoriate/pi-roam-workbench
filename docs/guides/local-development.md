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
