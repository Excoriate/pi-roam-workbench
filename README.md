# Workbench

![Workbench for Pi Roam · Follow one value through your code](docs/brand/banner.svg)

[Install](#install) · [Download v1.3.1 ZIP](https://github.com/Excoriate/pi-roam-workbench/archive/refs/tags/v1.3.1.zip) · [Community board](https://github.com/users/Excoriate/projects/8) · [Contribute](CONTRIBUTING.md)

**Why does a full queue reject the next job?** Workbench turns a
[Pi Roam](https://pi.dev/roam) answer into a walkthrough. See which layer
owns the decision, follow a single request and read the lines that change
the result. Turn on **Predict first** to hide each answer until you reveal it.

![Workbench follows a submission from caller to queue, reveals the capacity check and returns status 429](demo/walkthrough.gif)

_The Workbench player rendering a [sample answer](demo/answer.md). The queue
already holds three jobs when the next one arrives._

## Install

In a running Pi, open **Plugins → Add plugin** and paste the pinned source.
Roam fetches the plugin from GitHub. You can leave Node and npm out of
the installation. The ZIP above contains the source for inspection.

```text
git:github.com/Excoriate/pi-roam-workbench@v1.3.1
```

Check the proposed source and confirm. If you have the Roam CLI on your
path, the equivalent command is

```sh
pi-roam plugin install git:github.com/Excoriate/pi-roam-workbench@v1.3.1
```

Tested in the Pi Roam 1.10.0 Mac app and checked against the 1.11.0 SDK.
The terminal coding agent uses a different extension API.
If you have an earlier copy named `stdlib.workbench`, check its origin
[before switching sources](docs/guides/getting-started.md#switch-sources).

## Try a boundary case

Paste this into a private Roam message. Open **Workbench** (the grid beside
the composer), choose **Visual → Explain code**, review the draft and send it.

```text
Why does submit(3) reject the next job? Compare submit(2).
Use only this TypeScript example.
function submit(n: number) { return queue(n) ? 202 : 429; }
function queue(n: number) { return n < 3; }
```

Open **Walk through** under the answer. Find the return from the queue.
Does it send a status code or a boolean? Reveal the exchange. The queue
returns `false`. The caller turns that decision into `429`.

Turn off **Predict first**, select the boolean and choose **Pin step**.
Jump to the status code to compare both lines. Try the same move across
languages with **Visual → Trace a contract** and
[a Go field that goes missing on its way to Python](docs/guides/getting-started.md#compare-the-two-ends-of-a-contract).

Workbench reads the model's answer. It never runs those excerpts or
verifies the model’s account of the code. A malformed or branching
sequence may leave only Roam’s original answer. See the
[walkthrough format and troubleshooting](docs/guides/getting-started.md).

## Change the question

| If you want to understand…                     | Choose…                                            |
| ---------------------------------------------- | -------------------------------------------------- |
| Who owns state and what crosses each boundary  | Visual → System map                                |
| Which decision a layer hides from its caller   | Visual → Peel back layers                          |
| What changes if a constraint moves             | Visual → What if?                                  |
| How a retry might amplify a failure            | Engineering → Follow a failure                     |
| Which consumers depend on a contract           | Engineering → Who depends on this?                 |
| What remains after a long session              | Engineering → Hand off, then Resume with the brief |
| Where a choice flips as your priorities change | Everyday → Decision board                          |

Draft actions leave you in control of Send. **Blank canvas** and
**Decision board** create items in the current session immediately. Anyone with
session access can see them. See [access boundaries](docs/maintainers/security.md).

## Contribute

Found a step that points to the wrong line?
[Report it with a small example](https://github.com/Excoriate/pi-roam-workbench/issues/new/choose)
or [follow the work](https://github.com/users/Excoriate/projects/8).

From the repository root with Node 26.15.1, npm and Just installed, run
`just install` and `just ci`. See [development](docs/guides/local-development.md)
for browser prerequisites and the npm commands.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changes](CHANGELOG.md) · [MIT](LICENSE)
