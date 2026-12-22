# Contributing to Workbench

Start with a small example of the problem. For a walkthrough, include the
smallest synthetic Markdown answer that reproduces it. Show what should
stay visible when the player cannot interpret an answer.

Follow the [development guide](docs/guides/local-development.md) and run
`just ci` at the repository root. Add a regression test that fails before
the fix. For UI changes, check the control in Pi Roam and include the host
version and a redacted image or a short description of the result.

Open a pull request against main. Keep unrelated refactors separate.
[Community guidelines](CODE_OF_CONDUCT.md) apply. Use the
[private reporting route](SECURITY.md) for security issues.
