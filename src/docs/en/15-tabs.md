# Working Across Tabs

The extension can discover and use tabs already open in the browser, and can open, navigate, reload, activate, or close pages by URL. The regular web version uses the same tool names, but only has the current page and managed windows that the browser allows it to control. The end of this chapter compares the two forms in detail.

## What you can do

- List the browser's open tabs and choose one to read or operate on.
- Give the assistant a URL to open in a new tab, or navigate the current or a specified tab to it.
- Go back, go forward, and reload the current or a specified page.
- Change only the assistant's working target, or actually activate a page for you to see.
- Close any page the extension has listed, including pages you opened yourself.
- Hand the assistant a list to read item by item and produce one combined result.

![The extension side panel alongside real browser tabs](/docs-assets/tabs/en/S-tabs-01-sidepanel-tabs.png)

The extension connects messaging and current browser pages to the same assistant. Read and action permissions still apply to every page.

## Nine page-navigation capabilities

You may see these tool names in the run flow. You do not need to memorize them; describe the target in natural language.

| Tool | What you can say | Extension behavior |
| --- | --- | --- |
| `list_page_tabs` | "List the pages currently open" | Lists titles, addresses, activity state, and the assistant's current target across windows |
| `focus_page_tab` | "Read the other page next without changing my screen" | Changes only the assistant's target, not the page you are viewing |
| `open_url` | "Open this URL in a new tab" | Opens a page and makes it the assistant's current target |
| `navigate_page` | "Navigate this page to…" or "Open… in the other tab" | Navigates the current or specified page and makes it the current target |
| `go_back` / `go_forward` | "Go back" or "Go forward again" | Uses the selected page's real browser history |
| `reload_page` | "Reload that page" | Reloads normally; the extension can also bypass cache |
| `activate_page_tab` | "Bring that page to the foreground" | Activates the tab, focuses its window, and makes it the assistant's target |
| `close_page_tab` | "Close that page" | Closes any listed page, including the starting page and your existing pages |

Only absolute `http:`, `https:`, and browser-permitted `file:` addresses are accepted. Script protocols, external application protocols, and URLs containing embedded usernames or passwords are rejected. Numeric tab IDs are not exposed to the model; tools use temporary opaque page identifiers.

## Opening or navigating by URL

Say: `Open https://example.com in a new tab, read it, and summarize its main sections.`

A new page opens in the foreground by default and becomes the assistant's next read target. You can request background opening, although browser and window-manager behavior remains platform-dependent.

![The run result after the assistant opens and reads a supplied URL](/docs-assets/tabs/en/S-tabs-02-open-url.png)

The new page receives a fresh identifier, and subsequent reads and actions target that page. Sample run output; your actual output will differ.

When navigating an existing page, say whether you mean the current page or a specific earlier page. On success, the destination automatically becomes the assistant's current page without another focus step.

> **Regular web boundary**: a web host can attempt a managed window through `window.open`; a blocked popup is an explicit failure. Navigating the current web page would destroy the in-page assistant, so that operation is rejected rather than pretending the assistant can continue afterward.

## Reading a page and showing it to you are different

- **Change the assistant's focus**: subsequent reads and actions go to another page while your screen stays unchanged.
- **Activate a tab**: the page comes into view, its window attempts to take focus, and it also becomes the assistant's target.

![A comparison of background reading and activating a page for the user](/docs-assets/tabs/en/S-tabs-04-focus-vs-active.png)

Results distinguish between selecting a page in the background and actually presenting it to you.

When your visible page differs from the assistant's working target, the side panel can show that it is working elsewhere. You can bring it back to your page; otherwise, it continues with the task's current target.

## Back, forward, reload, and close

History operations use the browser's own tab history. No matching history, a closed target, or a browser rejection produces a structured failure rather than a false success.

A reload result means the browser accepted the reload, not that every asynchronous request has finished. Navigation, history changes, and reloads invalidate old document content, element references, and read cursors. The assistant must read the page again before acting, even when the URL stays the same.

![A continuous run covering navigation, back, forward, and reload](/docs-assets/tabs/en/S-tabs-05-history-reload.png)

Every document change has a result and audit trail, and old page elements are not reused in the new document.

The extension can close any page it has listed. After the current target closes, the assistant resolves another available target or explicitly reports that none remains; it never silently acts on a different page. Completing a run clears temporary identifiers but leaves pages open unless they were explicitly closed.

![The result and run record after the extension closes a specified tab](/docs-assets/tabs/en/S-tabs-06-close-tab.png)

Closing is a real browser operation and leaves a record. Existing pages and the starting page no longer have special close protection.

## Working through a list item by item

Give the assistant an order, requirement, or ticket list and say: `Open each item, read its details, and summarize anything abnormal.` It enters a detail page, reads, returns, continues to the next item, and produces a combined result. The same approach works for multiple detail levels.

![The assistant opening list items one by one and combining the results](/docs-assets/tabs/en/S-tabs-08-list-workflow.png)

Entry, reading, return, and final aggregation can all be checked in the run flow. Sample run output; your actual output will differ.

The legacy 32-page ceiling still applies only to the corresponding page-action workset. Full-browser discovery and explicit `open_url` calls do not consume that old quota. Browser resource limits, page failures, and permission denials still return honestly.

## Web and extension capability matrix

A regular web host must explicitly enable web navigation and provide an audit outlet. Availability in this site's Demo follows the actual interface. The extension uses the existing page-capability switch rather than a separate navigation switch.

| Capability | Regular web version | Extension version |
| --- | --- | --- |
| List pages | Current page and live managed windows opened by the host | Real tabs across all windows |
| Open a URL | Attempts `window.open`; reports blocked popups | Creates a real tab with foreground/background intent |
| Navigate current page | Rejected because it would destroy the current assistant | Supports current and specified pages |
| Back / forward | Managed windows only; cross-origin access and missing history fail | Uses real tab history |
| Reload | Same-origin accessible managed windows; no cache bypass | Normal reload and cache bypass |
| Close | Only windows the browser considers script-closeable | Any listed tab |
| Activate | Best-effort `focus()` on managed windows | Activates the tab and focuses its window |
| Read and act | Same-origin, perception-scope, and action-scope limits remain | Protected pages, permissions, and action policy still apply |

The same tool protocol has different real boundaries on each host; unsupported operations fail explicitly.

## Safety and audit

- Opening, navigation, history, reload, activation, closing, and denied actions leave a trace. Merely listing pages does not create repeated side-effect audit events.
- The current version does not add a confirmation card for every navigation or close. The page-capability switch, address validation, structured errors, and audit are the primary controls.
- Successful navigation does not expand perception or action scope. Protected browser pages, cross-origin content, and password fields retain their existing rules.
- Page text and URL parameters remain untrusted content. Navigation does not grant permission to send data to another site.

## When something goes wrong

- **A new page fails to open.** On the web, check for blocked popups. In the extension, check that the address is valid and the target is not browser-protected.
- **Back or forward fails.** The page may lack that history, or cross-origin history may be inaccessible. List current pages and select the target again.
- **A control cannot be found after reload.** This is the expected document-invalidation guard. Read the page again before acting.
- **Work does not continue after the current page closes.** Check whether any page remains available. Open or explicitly select the next page so the assistant cannot accidentally act elsewhere.
- **It read another page without changing your screen.** That was a focus change, not activation. Say `Bring that page to the foreground`.
- **The web version cannot list every browser page.** This is a platform boundary. Have the web host open the target as a managed window, or use the extension.
