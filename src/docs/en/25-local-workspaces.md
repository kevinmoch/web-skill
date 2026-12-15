# Local Workspaces: Access and File Operations

A local workspace gives the assistant access to one local folder you explicitly select. New sessions, connected external channels, and scheduled tasks can read, create, and safely modify files according to the same workspace configuration; browser permission and product controls always remain in force.

## Distinguish three file capabilities first

| Capability | Access scope | Can it write? |
| --- | --- | --- |
| Uploaded attachment | Files you select and keep with the session | Never rewrites your original |
| Downloads-folder reading | Browser download records and supported files inside it | Read-only; see [Downloaded Files](#/docs/downloaded-files) |
| Local workspace | One folder you authorize for persistent cross-session use | Creation and safe overwrite according to configuration |

Workspace tools are assistant-created tool code, not this local folder. Session scratch contains managed intermediate files and is also distinct from a local workspace.

## Supported environments and entry point

A desktop browser with File System Access API support and a host with local-workspace wiring are required. The reference extension provides the complete entry point; unsupported browsers show an explicit explanation instead of controls that would always fail.

Open **Console → Runs → Local Workspaces**. Before any folder is added, the page shows an empty state and **Add workspace** entry.

![The local-workspace empty state and Add workspace entry](/docs-assets/local-workspaces/en/S-local-workspaces-01-empty.png)

The system directory picker opens only after a real user click; neither the model nor a background task can open it for you.

## Add a folder

1. Click **Add workspace**.
2. Choose the intended access: **Read only** or **Read and write**.
3. Select a dedicated test or working folder in the system picker and complete browser authorization.
4. Return to the page and verify the folder alias, permission state, and individual switches.

![Read-only and read-write choices when adding a workspace](/docs-assets/local-workspaces/en/S-local-workspaces-02-add-mode.png)

Starting read-only allows a later upgrade. Selecting an existing folder highlights its current record rather than creating a duplicate workspace.

The browser may reject sensitive locations such as system roots or configuration folders. If a folder is moved, deleted, or externally revoked, follow the reauthorization or reselection prompt.

## What the three control layers mean

Each workspace card separates three layers:

1. **Browser permission**: granted, prompt, denied, or unavailable, based on the browser's live state.
2. **Product authorization**: allow all new sessions, read and search, create files/folders, overwrite existing files, and the overwrite-confirmation policy.
3. **Per-operation confirmation**: an individual action can still require confirmation even when the workspace is authorized.

![Browser permission, product switches, and overwrite policy on a workspace card](/docs-assets/local-workspaces/en/S-local-workspaces-03-permissions.png)

Browser and product permission must both be present; one side never bypasses the other.

Allowing all new sessions also lets connected channels and scheduled tasks inherit this configuration. With **Confirm before every overwrite**, a non-interactive run cannot silently overwrite; it receives a structured refusal and an audit record. Workspace-level automatic overwrite still requires permission, conflict detection, and backup compliance.

## Read, search, and use documents

After authorization, say: `Find sales-related workbooks in this workspace and summarize this month.` The assistant can list directories, find files, read supported formats, and pass `local:` references to document, large-table, and template tools.

![Chatbot finding and reading files through a local workspace](/docs-assets/local-workspaces/en/S-local-workspaces-04-chat-read.png)

The model receives content allowed by the current workspace; real file paths and directory handles do not enter the conversation.

Existing format boundaries still apply. Large tables are still computed locally first, and templates still require supported `.xlsx` / `.docx` inputs. An unreadable format produces an explicit error rather than being treated as an empty file.

## Create and overwrite files

You can ask the assistant to create text files and directories or write a current run artifact into the workspace. Existing-file updates support precise partial text replacement and safe whole-file replacement, with version-conflict detection.

![Confirmation and results before creating or overwriting a local file](/docs-assets/local-workspaces/en/S-local-workspaces-05-write-confirm.png)

Review the target, action, and confirmation policy before overwriting; unauthorized or conflicting changes stop before writing.

If another program modified the file after it was read, version validation fails instead of overwriting the newer content with old data. Existing targets, invalid paths, missing files, unsupported formats, and capacity limits are different errors with different remedies.

![A version conflict after an external program modified a local file](/docs-assets/local-workspaces/en/S-local-workspaces-06-conflict.png)

A conflict protects the latest external modification. Read again, review the difference, and decide what to do next.

## Pre-overwrite backups

Before a safe overwrite, the old content is saved in the managed backup area. The workspace card's backup entry lists relative path, time, and size, with these actions:

- **Download backup**: save the old version separately.
- **Restore to workspace**: requires valid write permission and confirmation.
- **Clean up**: remove backups through the current dialog, respecting quota and retention scope.

![Download, restore, and cleanup controls for pre-overwrite backups](/docs-assets/local-workspaces/en/S-local-workspaces-07-backups.png)

A backup is a managed copy, not an automatic mirror of the whole folder; real files change only when you restore or write them.

## Permission loss and reauthorization

When browser permission changes to prompt, a folder becomes invalid, or access is revoked externally, Chatbot shows a recovery notice. If direct side-panel authorization is supported, a **Re-authorize** button appears; otherwise **Open Console** takes you directly to Local Workspaces.

![The local-workspace reauthorization entry in Chatbot or the Console](/docs-assets/local-workspaces/en/S-local-workspaces-08-reauth.png)

Reauthorization requires a real user gesture and cannot be replaced by the model or a delayed background callback. After access returns, retry the original task.

**Disable** prevents future use. **Remove** deletes the workspace record, handle, and managed backups; it never deletes the real files in your local folder.

## Audit and troubleshooting

Workspace addition, updates, disablement, removal, reauthorization, and file list, search, read, create, overwrite, and denial can all produce audit records. Audit entries contain execution origin and structured error codes, but never file bodies, complete directory listings, handles, or real absolute paths.

![Audit records filtered by local-workspace or file events](/docs-assets/local-workspaces/en/S-local-workspaces-09-audit.png)

Follow the workspace card into the Audit Log to verify why an operation succeeded or was refused.

Common issues:

- **Unsupported browser**: use a supported desktop Chrome/Edge and a host with the capability wired.
- **Reauthorization is required**: complete the real grant from the recovery notice or Console, then retry.
- **Write switches are disabled**: resolve browser permission first; a read-only folder needs a read-write upgrade.
- **Non-interactive overwrite is refused**: this is the expected Confirm-every-time protection. Use an explicitly authorized workspace policy or return to an interactive run.
- **Files remain after workspace removal**: this is expected. Removal deletes the assistant's workspace record and managed backups, not the real folder.
