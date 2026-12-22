# Your first walkthrough

Open a private session. Use the grid button labeled **Workbench** beside
the composer. Type your question or use Roam’s **Quote** on a prior answer
first. Choose an action and inspect the resulting text before sending.
When the answer finishes, look for **Walk through** beside the original
Copy and Quote controls.

Try predicting the result with a different input. **Predict first** hides
the result and code inside the player. The original answer remains above.
The numbered buttons jump to individual steps. A connected path with three
to five neighbors shows the active pair in context. More complicated paths
show the sender and receiver alone.

## When the player stays hidden

The reader looks for a single linear sequence in a lowercase `mermaid`
fence. A separate flowchart and ordinary code fences are fine. Use short
identifiers, optional `participant A as Name` declarations, and 2–24
messages in the forms `A->>B: input` and `B-->>A: output`. Ask Pi to
trace just one input if the sequence uses branches, notes or loops.

To pair a snippet with a message, put a heading like
`### Step 2 — queue.ts` after the sequence. Follow it directly with a
language-tagged code fence of at most 12 lines and 1,200 characters.
The number refers to the message, including returns. Ambiguous headings
can leave a step without a sample. The reader skips answers over 64,000
characters. [See a complete example](../../demo/answer.md).

## Resume work

Supply a spec or quote the previous handoff and choose **Engineering → Resume**.
The optional **Project tasks** browser is for projects with
`.ai/tasks/YYYY-MM-DD-NNN_slug/manifest.json`. It checks the selected
record’s identity before offering its evidence. A file’s presence alone
cannot tell you whether the test passed.

## Switch sources

Open **Plugins** and inspect the Workbench source. A pinned tag stays
on that version. To replace it, record the old source, remove it in
Plugins and add the new pinned source. Re-add the previous source to
roll back. To uninstall, remove the source. Session items are separate.

If you installed a folder manually, preserve your original folder and
local edits before withdrawing it from the plugin root. If another tool
manages it, use that tool to switch. Check every pending change before
pressing Apply. Pi Roam applies changes across plugins together.
