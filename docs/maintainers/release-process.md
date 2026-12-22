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
