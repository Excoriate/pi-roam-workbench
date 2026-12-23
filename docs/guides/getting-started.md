# Your first walkthrough

[Try the player in your browser](https://excoriate.github.io/pi-roam-workbench/#demo)
with a fixed answer. To use it on your own questions,
[install Workbench](../../README.md#install) in Pi Roam.

Open a private session. Use the grid button labeled **Workbench** beside
the composer. Type your question or use Roam’s **Quote** on a prior answer
first. Choose **Visual → Explain code** and review the draft before sending.
When the answer includes a supported sequence, **Walk through** appears
beside Copy and Quote once Pi finishes.

**Blank canvas** and **Decision board** work differently. Choosing either
under **Create in session +** creates an item immediately. Anyone with
session access can see it. If creation is uncertain, check session items
before trying again.

Try predicting the result with a different input. Turn on **Predict first** to hide
the result and code inside the player. The original answer remains above.
The numbered buttons jump to individual steps. A connected path with three
to five neighbors shows the active pair in context. More complicated paths
show the sender and receiver alone.

## Compare the two ends of a contract

Type the example below, choose **Visual → Trace a contract** and send it.

```text
Why does a retry count of zero turn into three?
Go encodes this field with encoding/json and sends the body to Python.
Retries int `json:"retries,omitempty"`
Python reads the decoded dictionary with body.get("retries", 3).
Use these excerpts only. Compare zero with one.
```

Find the step that sends the field. Turn off **Predict first**, choose
**Pin step** and jump to the step where Python reads it. Go omits the
zero, so Python sees a missing key and chooses three. A value of one
survives both boundaries. Check the code on each side before relying on
the explanation. The language labels come from the answer’s code fences.

The two steps stack in a narrow pane. Pinning compares the steps you
choose, even when other calls happen in between. **Unpin**, closing the
player or turning on **Predict first** ends the comparison.

## When the player stays hidden

The reader looks for a single linear sequence in a lowercase `mermaid`
fence in the answer, outside quotes and lists. A separate flowchart and
ordinary code fences are fine. Close every fence. Ask Pi for one input
and 2–24 messages, including returns. Here’s a complete answer you can
ask Pi to reproduce. It pairs the call and its return with the source.

````text
```mermaid
sequenceDiagram
participant Job_API as Job API
Job_API->>Queue: queue(3)
Queue-->>Job_API: false
```

### Step 1 — submit.ts

```ts
const accepted = queue(3);
```

### Step 2 — queue.ts

```ts
return n < 3;
```

With three slots occupied, the comparison returns false.
````

Use ASCII letters, digits and underscores for identifiers. Replace
`Job-API` with `Job_API`. Declare participants once, before the messages.
Limit each line to 240 characters. Leave branches, notes, loops,
HTML tags and semicolons out of the sequence. Keep the entire answer
within 64,000 characters.

## When the steps appear without code

Keep the step headings together. An unrelated heading ends the reader’s
search for snippets. To pair a snippet with a message, put a heading like
`### Step 2 — queue.ts` after the sequence. Follow it directly with a
language-tagged code fence of at most 12 lines and 1,200 characters.
The number refers to the message, including returns. Ambiguous headings
can leave a step without a sample. Keep Step and the number in plain text. Use inline code for
a symbol and its value, as in `` ### Step 3 — `retries` returns `3` ``.
Put further explanation below the snippet.
The reader also recognizes Paso, Stap, Étape,
Passo, Schritt, Krok, Шаг, Adım and Langkah in that position.
[See a complete example](../../demo/answer.md).

## Resume work

Supply a spec or quote the previous handoff and choose **Engineering → Resume**.
The optional **Project tasks** browser is for projects with
`.ai/tasks/YYYY-MM-DD-NNN_slug/manifest.json`. It checks the selected
record’s identity before offering its evidence. A file’s presence alone
cannot tell you whether the test passed.

## Switch sources

Open **Plugins** and inspect the Workbench source. A pinned tag stays
on that version. Record the old source and check every plugin it provides
before removing it. If other plugins depend on it, plan their migration
first. For a source managed in Plugins, remove it there. Confirm Workbench
is gone before adding the new pinned source. Re-add the previous source to
roll back. To uninstall, remove the source. Session items are separate.

If you installed a folder manually, preserve your original folder and
local edits before withdrawing it from the plugin root. If another tool
manages it, use that tool to switch. Check every pending change before
pressing Apply. Pi Roam applies changes across plugins together.
