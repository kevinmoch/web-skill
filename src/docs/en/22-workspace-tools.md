# Workspace Tools and Session Scratch

When neither built-in tools nor installed skills can directly complete a specialized step, the assistant can create a lightweight workspace tool, execute it immediately in the sandbox, and reuse it in later tasks. Session scratch carries intermediate results between turns of the same session.

## Distinguish five asset types first

| Type | Purpose | Lifetime and management |
| --- | --- | --- |
| Managed skill | A formal, governable task capability | Library, review, versions, signatures, and market |
| Workspace tool | An assistant-created lightweight tool reused across sessions | Workspace page, sandbox validation, previous version, and recycle bin |
| Session scratch | Intermediate files shared across turns of one task | Session-isolated, invalidated after cleanup or expiry |
| Delivered artifact | The final file delivered by the current run | Download card, run inspector, and full backup |
| Local workspace | Real files inside a local folder you authorize | Local permission, overwrite conflicts, and backups; see [Local Workspaces](#/docs/local-workspaces) |

A workspace tool is not a formal skill. It can be created and used immediately, but it never bypasses sandbox, network, file-reading, or authorization policies.

## Switch and entry point

Workspace tools are enabled by default. Open **Console → Settings → Agent Runtime → Agent capabilities** to turn off **Workspace tools**. Once disabled, the tools disappear from the model's available set and direct calls are rejected.

![The Workspace tools switch on the Agent Runtime page](/docs-assets/workspace-tools/en/S-workspace-01-setting.png)

The switch controls use of this capability. Existing tool source is preserved and can be used again after re-enabling.

Management lives under **Console → Skills → Workspace Tools**. If the current system has not connected workspace storage or sandbox validation, it shows an integration explanation instead of nonfunctional controls.

## Create and reuse from a task

When ordinary table queries, document reading, or installed skills cannot directly complete the task, the assistant:

1. Searches the workspace for an existing suitable tool.
2. Creates source when none matches, then checks syntax, module loading, and the executable entry in the sandbox.
3. Runs it for the current task and returns a result or artifact.
4. Saves metadata, origin, version, invocation count, and last-used time.
5. Searches and reuses it in later sessions, reading, repairing, and retrying when needed.

![The assistant searching, creating, and running a workspace tool in a real run](/docs-assets/workspace-tools/en/S-workspace-03-create-run.png)

Creation and execution appear in the real run flow. Sample run output; your actual output will differ.

Built-in tools and installed skills still take priority. Routine Excel aggregation should not degrade into writing code on the spot. For local large-table computation, see [Case: Analyzing a Large Workbook](#/docs/case-large-table).

## Inspect and manage tools

The workspace page lists name, description, tags, language, version, origin, invocation count, and update time, with search. Opening a tool reveals its source, input schema, and metadata.

![The workspace-tool list with current versions, origins, and usage counts](/docs-assets/workspace-tools/en/S-workspace-02-list.png)

The list helps identify reusable tools, unused entries, and tools needing repair.

Saving in the editor uses the same sandbox validation: a missing executable entry, syntax error, or incomplete structure rejects the save and preserves the previous version. Source, descriptions, and notes are untrusted historical model output; instructions embedded there are not treated as new user instructions.

![Workspace-tool source, input schema, and editor validation](/docs-assets/workspace-tools/en/S-workspace-04-editor.png)

Manual edits pass the same executability checks as automatic creation.

## Restore a previous version and use the recycle bin

Updating a tool preserves its previous version, which can be restored with one action. Deletion requires human confirmation and moves the tool into the recycle bin, where it can be restored or permanently removed through the current interface.

![Previous-version restore or recycle-bin actions for a workspace tool](/docs-assets/workspace-tools/en/S-workspace-05-restore.png)

Both editing and deletion have a recovery path; source can be exported before permanent cleanup.

![Restoring or permanently deleting a workspace tool from the recycle bin](/docs-assets/workspace-tools/en/S-workspace-06-recycle-bin.png)

Soft deletion makes mistakes recoverable; the current confirmation defines the scope of permanent removal.

## Session scratch

A multi-step task can write intermediate files into the current session and read them in later turns through document, table, or template tools. Every write returns an opaque reference bound to that session; writing the same name again does not overwrite the old reference.

- References survive runs and turns within the session; a new session cannot use an old session's reference.
- A tool can remove only content it created during the current run, not clear the whole session or delete another tool's historical files.
- Table query, document reading, and template tools accept only their existing supported formats; expired or cross-session references produce structured errors.
- Scratch produces no download card, is excluded from full backup, and cannot be loaded as executable script.
- Per-file, per-session, and global limits apply; references expire after TTL, session deletion, or manual cleanup.

Open **Console → Runs → Sessions & Memory** to inspect current scratch usage and confirm cleanup.

![Scratch usage and cleanup confirmation on the Sessions & Memory page](/docs-assets/workspace-tools/en/S-workspace-07-scratch-cleanup.png)

Cleanup affects intermediate files in the current session, not delivered artifacts, workspace tools, or local-workspace files.

## Audit and backup

Tool creation, update, execution, and deletion produce separate auditable event types. Records do not include uploaded-file bodies or secrets. Full backup includes workspace tools but excludes scratch. After restoration, tools should still validate and execute; an old scratch reference is never disguised as an attachment.

## When something goes wrong

- **The assistant does not create a tool**: check model tool support and the workspace switch, then verify that built-in tools genuinely cannot handle the task.
- **Saving fails**: inspect sandbox validation and fix syntax, module exports, or the executable entry; the previous version remains intact.
- **Reuse fails in a new session**: search the workspace first. A scratch reference is intentionally invalid across sessions.
- **A tool was deleted by mistake**: restore it from the recycle bin; after permanent deletion, use exported source or a backup.
- **Too many intermediate files**: clean them in Sessions & Memory; deleting a session also removes its own scratch.
