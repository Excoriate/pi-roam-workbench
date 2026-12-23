# Access boundaries

For privacy, try Workbench in a private session first. Check who can
access the session before you create a canvas or decision board.

Workbench runs in the Roam web interface. Install only reviewed code.
The host supplies the UI, conversation, workspace and file APIs. A plugin
runs with real access to its host. The following limits describe this code.

- The reader parses finished Markdown and renders excerpts as text. It
  does not execute them or check them against the filesystem.
- Composer actions insert editable text. Inspect it before sending. Tools
  available to the model determine what it can do after you press Send.
- Project tasks opens the current location and lists a specific directory.
  Selecting a task reads its manifest and checks for supporting files.
  Opening a file uses the host's file pane. These checks are not a sandbox.
- Blank canvas and Decision board create session items immediately.
  People with access to the session can see them. The board keeps its
  inputs in widget state.
- The plugin has no server facet, analytics endpoint or bundled runtime
  dependency. Pi Roam handles model requests and source updates.

For a report, use [the private channel](../../SECURITY.md). Review changes
to data access, dependencies and workflow permissions before merging.
