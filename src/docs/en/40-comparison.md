# Capability Comparison: Web vs Extension

Both forms use the same conversation and Console components, but browsers grant them different permissions and each system connects different capabilities. This chapter summarizes current behavior. “Yes” means the component supports the capability; actual entry points still follow your system's interface.

![M-31 Current capability boundaries: the web version focuses on the current site and managed windows, while the extension adds full-tab navigation, messaging platforms, scheduled execution, and authorized local folders, all subject to permissions and audit](/docs-assets/comparison/en/M-31.svg)

Broader reach does not remove authorization, redaction, or audit requirements.

## How to tell which form you are using

- **Where the assistant lives**: a drawer inside a website is the web version; a browser side panel is the extension.
- **Where the Console opens**: an internal site page is the web version; an extension options page is the extension.
- **Check actual pages and switches**: the full Console contains 6 groups and 31 pages, but a host can hide pages or show an unwired state. Check **About & Diagnostics → Wired capabilities**.

## Conversations and input

| Capability | Regular web version | Reference extension | Details |
| --- | --- | --- | --- |
| Ask, stream, stop, retry, edit, copy, delete with undo | Yes | Yes | [Chat basics](#/docs/chat-basics) |
| Full message timestamps | Yes | Yes | [Chat basics](#/docs/chat-basics) |
| Create, search, archive, and delete sessions; reopen into a blank chat | Yes | Yes | [Sessions](#/docs/sessions) |
| Six base interaction cards and task-specific confirmation cards | Yes | Yes | [Interaction cards](#/docs/interactions) |
| Generative UI, combined charts, and preserved form state | Yes | Yes | [Generative UI](#/docs/generative-ui) |
| Images, text, PDF, Word, Excel, PPTX, legacy XLS, and Outlook MSG | Yes, subject to model and extractor availability | Yes | [Attachments](#/docs/attachments) |
| Local large-table aggregation, filtering, deduplication, pivot, and multi-sheet export | Yes, with the table reader | Yes | [Large-table case](#/docs/case-large-table) |
| Voice and camera | Yes | Yes, with first-time device permission handed to a regular tab | [Attachments](#/docs/attachments) |
| Vision delegation | Yes, for document images and explicit page-image descriptions, with prior notice | Yes | [Models](#/docs/models), [Privacy](#/docs/privacy) |
| Channel and scheduled-result sessions | Depends on host wiring | Yes | [Sessions](#/docs/sessions) |

## Pages and tabs

| Capability | Regular web version | Reference extension | Details |
| --- | --- | --- | --- |
| Read current page, current address, and semantic controls | Current page and declared scope only | Authorized web pages | [Page perception](#/docs/page-perception) |
| Explicit page-image description | Yes, with image capture and vision capability | Yes | [Page perception](#/docs/page-perception) |
| Nested cross-origin frames | Browser- and host-dependent | Reads text and images across nested frames | [Page perception](#/docs/page-perception) |
| WPS WebOffice / KooTable online documents | No extension capability is promised for the regular web guide | Yes, read-only, with separate listing and reading consent | [Page perception](#/docs/page-perception) |
| Click, fill, submit, hover, drag, and four-way scroll | Current system and action scope only | Authorized pages, subject to policy | [Page actions](#/docs/page-actions) |
| List tabs | Current page and live managed window references | Real tabs across all windows | [Tabs](#/docs/tabs) |
| Open a URL | Attempts a managed window; blocked popups fail | Creates a real tab | [Tabs](#/docs/tabs) |
| Navigate current page | Rejected because it would destroy the in-page assistant | Current or specified page | [Tabs](#/docs/tabs) |
| Back, forward, and reload | Managed windows; no cache bypass | Real history and reload | [Tabs](#/docs/tabs) |
| Activate a page | Best-effort managed-window focus | Activates the tab and focuses its window | [Tabs](#/docs/tabs) |
| Close a page | Script-closeable windows only | Any listed tab | [Tabs](#/docs/tabs) |
| Work through a list | Within the current site or managed windows | Across tabs and sites | [Tabs](#/docs/tabs) |

## Artifacts and local files

| Capability | Regular web version | Reference extension | Details |
| --- | --- | --- | --- |
| View and download dashboards, documents, slides, and Excel artifacts | Yes | Yes | [Artifacts](#/docs/artifacts) |
| Editable PPTX/DOCX, printing, and PDF | Yes, with the document surface | Yes | [Artifacts](#/docs/artifacts) |
| Declarative charts and current slide theme/layout behavior | Yes | Yes | [Artifacts](#/docs/artifacts) |
| Excel/Word templates and attachments from earlier session messages | Yes | Yes, plus online-document sources | [Template case](#/docs/case-template) |
| DWG viewing, measurement, overlay, and comparison | Yes | Yes, plus the browser download list | [DWG](#/docs/dwg-viewer) |
| Read the downloads folder | Not provided by this site's Demo | Yes, read-only, with separate list and read consent | [Downloaded files](#/docs/downloaded-files) |
| Authorize a local folder for cross-session reading and writing | Depends on File System Access support and host wiring | Yes, with conflict detection and pre-overwrite backups | [Local workspaces](#/docs/local-workspaces) |

## Skills, market, and automation

| Capability | Regular web version | Reference extension | Details |
| --- | --- | --- | --- |
| Skill library, editor, install, export, and integrity | Yes | Yes | [Skill management](#/docs/console-skills) |
| Skill market, multiple sources, and install preview | Yes, with market wiring | Yes | [Skill market](#/docs/skill-market) |
| Anonymous publisher identity, identity backup, and My publications | Yes, with market write capability | Yes | [Skill market](#/docs/skill-market) |
| Convert non-JS skills into dual-version browser JS skills | Yes, with a conversion model and review flow | Yes | [Skill market](#/docs/skill-market), [Governance](#/docs/console-governance) |
| Create, reuse, restore, and recycle workspace tools | Yes, with workspace storage and sandbox | Yes | [Workspace tools](#/docs/workspace-tools) |
| Session scratch for cross-turn intermediate files | Yes, isolated and cleaned with the session | Yes | [Workspace tools](#/docs/workspace-tools) |
| Scheduled tasks | A regular web host can connect the scheduler runtime; Demo availability follows its actual entry | Yes, with explicit MV3 offline/restart boundaries | [Scheduled tasks](#/docs/schedules) |
| Messaging channels | Requires a suitable channel host; a regular page does not gain extension service-worker capabilities | Current 10 channel kinds | [Channels](#/docs/channels) |
| External connectors | Requires connector runtime and management wiring | Current 24 connectors and per-session picker | [Connectors](#/docs/connectors) |
| Custom remote MCP | Yes, with the management port | Yes, with page-provided temporary sources separated | [Connections](#/docs/console-connections) |
| Full Console component set | 6 groups and 31 pages; wiring and hiding determine visibility | Same full set, with currently connected reference-extension capabilities | [Console tour](#/docs/console-tour) |

## Permissions and data boundaries

| Capability | Constraint | Details |
| --- | --- | --- |
| Page reading and actions | Password values are not read; ordinary visible sensitive fields can still enter model context; remembered consent is revocable | [Page perception](#/docs/page-perception), [Page actions](#/docs/page-actions) |
| Arbitrary navigation and closing | No new per-navigation confirmation; the capability switch, address validation, and audit apply | [Tabs](#/docs/tabs) |
| Market and external services | Each market, channel, connector, and model provider receives the data required by its own path | [Privacy](#/docs/privacy) |
| Scheduled tasks | Mutation confirmation, run budget, unread state, and history; no 24/7 browser promise | [Scheduled tasks](#/docs/schedules) |
| Local workspaces | Only authorized folders; conflict detection and backups for overwrite; non-interactive overwrite follows confirmation policy | [Local workspaces](#/docs/local-workspaces) |
| Downloads folder | A separate authorization surface from local workspaces; downloaded-file reading remains read-only | [Downloaded files](#/docs/downloaded-files) |

## When things do not line up

- **A page or button is missing**: check **About & Diagnostics → Wired capabilities**, then confirm the current form and browser platform limits.
- **The same tool behaves differently by form**: read the corresponding chapter's real boundary, especially for navigation, popups, cross-origin content, and local folders.
- **A screenshot differs from your interface**: check the current version combination and the site's language/theme settings.
