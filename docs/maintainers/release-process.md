# Release Workbench

1. Check that the release version matches the package, manifest, changelog
   and installation example. Use a new version for every published change.
2. Run `just ci` from a clean installation. Review the demo frames for
   accuracy and private data. Try the plugin in Pi Roam with a synthetic
   conversation and check the player, Copy and Quote.
3. Confirm **CI required** succeeded on the exact main commit. Check that
   the proposed version has no existing tag or release.
4. Create a GitHub release for that commit with the tag `v<version>`.
   Describe behavior changes, host versions tested and relevant limitations.
   Workbench ships directly from source. There is no npm publish step.
5. Check the release and tag, install the documented source in a clean Pi
   and confirm the source is ready and the plugin is enabled. Recheck the
   walkthrough. If verification fails, disclose it and fix forward.

## Publish the website

The [project site](https://excoriate.github.io/pi-roam-workbench/) uses
GitHub Pages with **GitHub Actions** as its source. Pull requests build and
test the site without publishing. CI on the upstream `main` branch uploads
only `node_modules/.cache/workbench-site`. The deployment job waits for **CI required** and checks
the current branch tip against the latest immutable stable release. It
compares root plugin sources, manifests, the lockfile and sample answer.
Keep that list current when moving or adding runtime files.

A docs change can publish without a new plugin release. If the checked
files differ, CI leaves the current site in place. After verifying the
new release in step 5, run **Actions → CI → Run workflow** on `main`.
Check that the **Deploy the tested site** step ran. A skipped step can
leave a green workflow and an older site.

Check the Pages URL in a signed-out browser. Compare the HTML
`meta[name=revision]` with the deployed commit. From that checkout after
`just site`, run the following with `DEPLOYED_COMMIT` set to the 40-character commit ID.

```sh
GITHUB_SHA="$DEPLOYED_COMMIT" PAGES_URL=https://excoriate.github.io/pi-roam-workbench/ node site/check.mjs
```

Check the social preview and follow the installation link as well. If a
deployment fails, inspect the run and the live revision before retrying.
Restore the last working site source through a reviewed change on `main`
and repeat these checks. Leave published plugin tags intact.
