# Privacy and Where Your Data Goes

Assistant data has more than one destination: the model service, remote tools, skill markets, messaging platforms, and local folders are separate paths. This chapter explains what each recipient gets, where to control it, and how to verify it.

## Identify the destinations first

| Recipient or storage location | What it can contain | When it happens |
| --- | --- | --- |
| This browser | Sessions, run history, memory, skills, settings, profiles, workspace tools, schedules, and connection configuration | Normal use and persistence |
| Your selected model provider | Current prompt, required conversation context, page/tool results, attachment content, and profile conclusions | A conversational run |
| A remote MCP or connector service | Parameters, attachment references, or actual bytes uploaded by the host for that tool call | Calling the corresponding external tool |
| A skill market | Search queries, downloads, and skill packages, descriptions, and publisher identity when publishing | Browsing, installing, publishing, or managing your skills |
| A messaging-channel platform | Incoming messages reach the assistant, and assistant replies return to that platform | Channel receipt or reply |
| An external image/document server | Requested address, your network address, and access time; document content depends on the reading path | After you allow cross-origin retrieval |
| A local folder you authorize | Reading, creating, or overwriting files you designate | After folder authorization and a corresponding operation |

![M-33 Current data destinations: local browser storage, models, remote tools, markets, messaging platforms, and authorized local folders are separate; password fields and unauthorized folders do not enter](/docs-assets/privacy/en/M-33.svg)

Each recipient has its own trigger and control. “Everything goes only to the model” is not an accurate description of these paths.

## Permission boundaries

- Page reading is constrained by the current page, host-declared scope, same-origin/cross-origin capabilities, and extension permissions. Password values do not enter perception results, and hidden fields retain their protections.
- Page actions run under your login session. Side-effecting actions follow the current confirmation policy, and remembered consent can be revoked.
- The extension can discover and navigate existing tabs, but protected pages, address validation, and action scope still apply. See [Working Across Tabs](#/docs/tabs).
- A local workspace accesses only the folder you explicitly choose. It does not enumerate the whole disk or accept an arbitrary operating-system path supplied by the model.
- Page text, skill files, tool metadata, and external responses are untrusted content. Text alone cannot expand permissions.

> **Password-field protection does not make every ordinary field safe.** Sensitive content written into an ordinary field, page body, or tool result can be sent when that content enters a model or external-tool path. Review the actual content before sending.

## What attachments and large files actually send

Attaching a file prepares it locally; it enters a run only when you click **Send**.

| Content | Current processing and sending behavior |
| --- | --- |
| Images | The image itself; an oversized image uses a compressed copy without rewriting the original |
| Text (txt, md, csv, etc.) | Text is read; ordinary inline text is truncated when it exceeds the current character budget |
| PDF | The whole file when the model supports it; extracted text can be used instead when reading limits or model rejection require it |
| Word / Excel / PowerPoint | Content is read in the browser and originals remain available for batch reading; model input consists of the body, samples, and tool results used by that run |
| Legacy `.xls` | Converted in local memory for reading, without an online conversion service or changes to the original |
| Outlook `.msg` | Subject, sender, recipients, and body are read locally; email HTML, scripts, and macros do not execute, and reading never sends or modifies mail |
| Large workbooks | Full-table computation happens locally first; the model receives a profile, small samples, and aggregate results rather than every raw row |
| Local-workspace files | File operations happen locally; content read for an answer still enters the selected model or external-tool path |

![XLS and MSG attachments are read locally](/docs-assets/attachments/en/S-attachments-11-xls-msg.png)

Legacy formats and email do not require an online converter; content needed for an answer can still go to the model.

## Page images and vision delegation

An ordinary page read starts with text. **Page image capture** allows images to accompany perception results, with captured, omitted, and failed counts visible in the interface.

When the primary model cannot see images, document images and **page images you explicitly ask the assistant to describe** can be delegated after notice to an available vision model in your model list. That model may belong to another provider. The card identifies the recipient, quantity, and source; declining sends nothing. Ordinary page reads do not automatically capture images because this path exists.

Adding an image to a document is a separate authorization. Page-hosted and internet-hosted images are asked separately, and the external server learns your network address and access time. Consent for one source does not authorize the other.

![The Page Skills page with image capture and recent perception records](/docs-assets/console-connections/en/S-console-conn-04-page-skills.png)

The image switch and each read record can be reviewed in the Console.

## Skill markets and publisher identity

- SkillHub is read-only for browsing and installation. A custom market allows publishing only when its source capabilities and current identity support it.
- A publisher alias is not real-world identity verification. Creating an alias generates a cryptographic random identity locally; the market stores the publisher record and secret hash rather than a deployment-wide shared token.
- Identities are isolated by market origin. A lost identity cannot be reclaimed from an alias or IP address, so use **encrypted export** to preserve it. Import/export passwords contain at least 10 characters and include visibility controls.
- Publishing sends skill files, descriptions, and source-required metadata to the selected market. A converted JS skill does not claim the original publisher's signature.
- Search terms, source selection, and My publications operations contact the corresponding market. After a source switch, late responses from the old source cannot populate the new view.

See [Skill Market and Publishing](#/docs/skill-market).

## Messaging channels and connectors

**Channels** carry messages in and out. Incoming text becomes Chatbot session content and enters a model run, while the final assistant reply returns to the platform. Each platform has its own outbound window, quota, reconnect, and offline boundaries. Channel tokens, QR results, and credentials live in extension-managed storage; they are not exposed in plaintext to Console cards, logs, audit records, or screenshots. Extension storage is not the operating-system keychain.

**Connectors** call external services. Their configuration can contain keys, access tokens, or self-hosted addresses; secret fields are not revealed after saving. OAuth2 can use the browser authorization flow, with manual-token fallback. An external service receives the data required for that tool call, and the Composer selector decides which globally enabled connectors are available in the current session.

![The channel catalog and its configuration entries](/docs-assets/channels/en/S-channels-01-grid.png)

Channels and connectors have their own enable, test, and removal controls; credentials must not enter cards or audit records.

See [Channels](#/docs/channels) and [Connectors](#/docs/connectors).

## Scheduled tasks, local workspaces, and scratch

A scheduled task persists its name, schedule, time zone, instruction, session routing, and execution history. Execution uses the current active model and enabled tools/connectors, so the instruction and required context enter the model. Browsers and extensions do not promise 24/7 availability; offline, coalesced, skipped, and dropped states are surfaced.

A local workspace stores its directory handle in same-origin IndexedDB, never in a session, runtime configuration, or localStorage. Read, create, overwrite, denial, and conflict events can be audited without recording file bodies, full directory listings, handles, or real absolute paths. Pre-overwrite backups live in managed storage and can be downloaded, restored, or cleaned.

**Session scratch** is a cross-turn intermediate-file area isolated by session. It is cleaned when the session is deleted, explicitly cleared, or expired by TTL. It produces no download card, is excluded from full backup, and is not a local workspace.

See [Scheduled Tasks](#/docs/schedules), [Local Workspaces](#/docs/local-workspaces), and [Workspace Tools](#/docs/workspace-tools).

## Profiles and memory

Memory has session, skill, and user layers, visible and deletable under **Runs → Sessions & Memory**. The user-profile switch **Learn from how you answer** is off by default; the Demo can enable it for demonstration.

| Content | Where it goes |
| --- | --- |
| Raw answer and selection records | Stay on this device, with encrypted-storage settings and a retention cap |
| Distilled profile conclusions | Provided to the model as background in later runs, with size and eviction rules |
| Profile files | Exported and imported by you; suspected credentials cause rejection |

Profile entries can be read and deleted individually. Turning off learning offers a choice to preserve or clear existing content. See [Settings](#/docs/console-settings) and [Run History](#/docs/console-runs).

![Profile entries are readable and individually deletable](/docs-assets/console-settings/en/S-privacy-02-profile-entries.png)

Raw records staying local does not mean distilled conclusions are withheld from the model; the interface manages them separately.

## Backup, diagnostics, and deletion

- A full backup can include sessions, skills, settings, workspace tools, schedules, and connector configuration, and can contain sensitive material. Follow the on-screen warning when storing it.
- Scratch, local-directory handles, and pre-overwrite backup directories have specific exclusion rules. Backup does not copy the actual files in a local workspace folder.
- Publisher identity uses a separate encrypted-backup flow.
- Diagnostic export strips model keys, but you should still inspect any diagnostic file before sharing it.
- Deleting a session removes its messages, run history, and channel binding; there is no undo window.
- Clearing browser site data removes that site's local data; extension data follows the browser's extension-management rules.

![Backup, diagnostics, and current version information on the About page](/docs-assets/console-settings/en/S-console-set-12-data-backup.png)

Before migrating, understand what each backup includes and excludes, and review merge/overwrite notices before importing.

## What you can control

| Goal | Entry point |
| --- | --- |
| Page images and image attachments | Settings → Agent Runtime → Multimodal |
| User profile and learning | Settings → Privacy & User Modeling |
| Skill-script network and uploaded-file access | Settings → Sandbox & Security |
| Revoke page/download consent | Connections → Page Skills → Remembered page actions |
| Market source and identity | Skills → Skill Market → My publications |
| Channel/connector enablement and credentials | Connections → Channels / Connectors |
| Scheduled tasks and chat-management tools | Settings → Agent Runtime; Runs → Scheduled Tasks |
| Local-folder permission, overwrite, and backups | Runs → Local Workspaces |
| Workspace tools and scratch | Skills → Workspace Tools; Runs → Sessions & Memory |
| Full backup and diagnostics | Settings → About & Diagnostics |

## When something goes wrong

- **A profile entry should not be sent**: delete it individually, then decide whether to disable learning and clear existing content.
- **Page images should not leave**: turn off Page image capture; image attachments use a separate switch.
- **An external service received unintended content**: stop the connector/channel or revoke access, inspect the run and audit records, and follow the platform's process for content already sent.
- **Local permission has expired**: reauthorize it in Local Workspaces. If the real folder was moved or deleted, select it again instead of relying on the old handle.
- **Preparing a device migration**: handle the full backup, publisher identity, and actual local-workspace files separately because their boundaries differ.
