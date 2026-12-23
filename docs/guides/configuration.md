# Configuration and controls

Workbench has no settings page or configuration file. You can configure
each decision board, tailor drafts and control individual walkthroughs.
Project task history is optional.
Pi Roam supplies the model and tools. To update or remove
Workbench, [check how you installed it](getting-started.md#switch-sources).

## Tailor a draft

Choose an [action](actions.md). Edit the draft in the composer to specify
files, language or a case to compare. The built-in templates stay the same.

Review the draft before sending. A request to avoid edits is an instruction
to Pi. Your session's tools determine what Pi can do.

## Explore an answer

New players start closed with prediction off. Choose **Walk through** on
a finished answer. Jump to a numbered step or use **Previous** and **Next**.

- Turn on **Predict first** to hide the exchange and code in the player.
  The original answer stays visible. Choose **Reveal exchange** to check
  your prediction.
- Turn prediction off, choose **Pin step**, then jump to another step to
  compare them. **Unpin**, **Hide walkthrough** or turning prediction on
  clears the pin. Closing and reopening the same player keeps your
  prediction setting and starts again at step 1.

No player? Ask for one lowercase `mermaid` block with a `sequenceDiagram`
and 2–24 messages, one per line. Keep branches and notes outside it.
See [walkthrough examples and limits](getting-started.md) for missing code.

## Set up a decision board

**Everyday → Decision board** creates a saved comparison immediately.
**Visual → Blank canvas** creates a drawing. Both are visible to session
members. The buttons require a session, a side pane and permission to
create the item. If creation is uncertain, check session items before retrying.

1. Enter a question (180 characters). Name two choices and rename any
   of the four factors (60 characters per name). They start as Fit,
   Affordability, Time saved and Flexibility.
2. Set the four weights from 0 to 5. All start at 1. Zero skips a factor.
   Keep at least one positive weight.
3. Score each choice from 1 to 5. Higher is better. Leave `?` for unknowns.
4. Record assumptions (up to 4,000 characters) and look for **Saved**.
   If saving fails, reopen the board and check your edits.

The board multiplies the weighted average by 20. With one active factor,
a 4 scores 80. An unknown score gives a range of 20–100. A choice leads
only when its minimum beats the other's maximum.

Try changing the weights. If A wins on time saved and B wins on affordability,
give both factors equal weight and set the others to zero. Raise the
weight of affordability by one. Does the lead change?

For a second opinion, mention the board with `@` in chat, choose
**Everyday → Challenge my take** and review the draft before sending.

## Find project tasks

Open **Project tasks** in a session whose working folder contains
`.ai/tasks/`. Search by date, ID or name. Search covers loaded folders
only, six results per page. Automatic loading stops at 1,000 entries.
Choose **Load more folders** for a partial list or **Refresh** after changes.

Use `YYYY-MM-DD-NNN_slug` for task folders (180 characters maximum).
Use lowercase ASCII letters and digits, with single hyphens between words.

Inside each task folder, Workbench looks for these files.

- `manifest.json` enables task drafts when valid.
- `01-task-requirements-initial.md` holds the optional original request.
- `verification/results.md` holds optional check results.

For `2026-12-21-012_check-stocks`, this minimal manifest works.

```json
{ "task_id": "2026-12-21-012" }
```

The full folder name also works as `task_id`. If present, `slug` must
match. Use a regular text file up to 256 KiB. Check file access and
avoid symbolic links if loading fails.

**Draft next step** offers Resume, Independent review, Verify behavior
and Hand off. Each asks Pi to confirm the task identity before reading
supporting files.

## Read the task summary

The minimal manifest leaves the summary **Unknown**. Add these optional
fields to show a recorded state, zero pending reviews and one effect
without an observation.

```json
{
	"task_id": "2026-12-21-012",
	"phase": "Review",
	"status": "Ready",
	"pending_dispatches": [],
	"effects": [{ "op": "Run checks" }]
}
```

- **Recorded state** combines `phase` and `status`. Start each with an ASCII
  letter. Use only ASCII letters, spaces and hyphens, up to 41 characters.
- **Pending reviews** counts entries in `pending_dispatches` and
  `pending_adversarial_dispatches` together.
- **Effects without observations** combines `effects`, `external_writes`
  and `git_mutations`. An entry counts until its `observed` field contains
  text beyond whitespace. An observation can describe a failure.

An empty list contributes zero. If all lists for a count are absent, or
one is present with the wrong type, the count is **Unknown**. Check
the actual results before relying on the recorded status.
