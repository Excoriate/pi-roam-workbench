# Contributing to Workbench

Start with the question a reader could not answer. A tiny example is
enough. You can contribute one without installing any developer tools.

## Report a problem or suggest a workflow

Check the [community board](https://github.com/users/Excoriate/projects/8)
for related work. [Open an issue](https://github.com/Excoriate/pi-roam-workbench/issues/new/choose)
with the Roam and Workbench versions, the action you took, what you
expected and what appeared. Use invented data. For example, “I clicked
step 3 of the queue example and saw the caller’s status code. I expected
the queue’s boolean.”

For a parsing problem, include the smallest Markdown answer that still
shows it. Wrap it in four backticks to preserve the inner code fences.
Keep real conversations, private code, owner links and credentials out of
public reports. [Report security concerns privately](SECURITY.md).

## Make a first change

Fork the repository, clone your fork and create a branch from `main`.
From the repository root with Node 26.15.1, npm and Just installed, run

```sh
just install
just ci
```

The [development guide](docs/guides/local-development.md) covers Chromium,
the npm equivalents and testing in a separate Pi. Use the smallest check
that exercises your change while you work.

| What you want to change           | Start here                                        | Focused check                         |
| --------------------------------- | ------------------------------------------------- | ------------------------------------- |
| Which code appears at a step      | [Trace parser](trace.ts) and [player](replay.tsx) | `node --test test/trace.test.mjs`     |
| What a draft asks Pi to do        | [Drafts](model.ts) and [labels](messages.ts)      | `node --test test/workbench.test.mjs` |
| How a choice changes the decision | [Decision board](board.ts)                        | `node --test test/board.test.mjs`     |

For the public site, [build and test the page](docs/guides/local-development.md#work-on-the-website)
with `just site`. Include the phone and desktop results in your pull request.

For a bug, add a failing example first. Keep a nearby case that already
works. For instance, a quoted code block must stay out of the player
while an adjacent numbered example still opens at the correct step.

## Open a pull request

Run `just ci` again. Target `main` and explain the reader-visible change,
one example and one behavior you preserved. Link the issue if one exists.
For plugin UI changes, try the interaction in Roam and report the host version.
Include a synthetic screenshot or a short account of what you saw. If you
could not run the app, say which interaction still needs a check.

Keep unrelated refactors separate. CI must pass and review threads must
be resolved before merge. The [community guidelines](CODE_OF_CONDUCT.md)
apply to issues and reviews.

If you change the [banner](docs/brand/banner.svg) or [logo](docs/brand/mark.svg),
check the SVG on light and dark backgrounds at phone and desktop widths.
Keep the artwork self-contained so a fork can display it offline.
