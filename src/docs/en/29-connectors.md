# Connectors: Connecting External Services

Connectors add external-service tools to the assistant: searching documents, meetings, knowledge bases, content services, or self-hosted APIs. They differ from [Channels](#/docs/channels): channels carry messages in and out, while connectors provide tools for the current task.

## What you can do

- Find connectors by category or keyword and inspect configuration and enablement.
- Configure remote MCP, OAuth2 MCP, or plain HTTP services, test connections, and manage credentials.
- Choose which connectors are available in the current conversation from the composer.
- Configure the WeLink connector's URL and transport, preserving the migration result of older MCP configuration.
- Review enablement, configuration, and invocation audit without exposing credentials in logs or screenshots.

## The catalog of 24 connectors

Open **Console → Connections → Connectors**. The current catalog is grouped by integration type:

| Category | Connectors |
| --- | --- |
| Remote direct MCP (8) | WeLink, Tencent Docs, Tencent Meeting, Tencent Lexiang, Tencent Weiyun, Didi, Youdao Note, Dify |
| OAuth2 MCP (5) | Qichacha, Tencent Ardot, Notion, OpenAlex, Dida365 |
| Plain HTTP OpenAPI (11) | Tencent IMA, Tencent News, WeChat Reading, QQ Music, Fliggy, Baidu Map, Ctrip Wendao, Meituan Travel, Yuandian, RAGFlow, WeKnora |

![Connector cards, category filters, search, and enablement states](/docs-assets/connectors/en/S-connectors-01-grid.png)

Each card identifies its integration type and current state. Enablement should become usable only when its required configuration is present.

![Filtering connectors by category and keyword](/docs-assets/connectors/en/S-connectors-02-filter-search.png)

Filters change only the current view, not saved enablement.

## Three integration types

### Remote direct MCP

Use this type when the service already has a remote MCP endpoint. Its configuration dialog shows the address, transport, and required credentials. WeLink belongs to this category and retains an editable MCP URL and transport.

![Address, transport, and credential configuration for a remote MCP connector](/docs-assets/connectors/en/S-connectors-03-remote-mcp.png)

A saved configuration can be tested with a real connection, and failures remain visible in the dialog or card state.

### OAuth2 MCP

Qichacha, Tencent Ardot, Notion, OpenAlex, and Dida365 support OAuth2. The extension can complete authorization through `chrome.identity.launchWebAuthFlow`; a **manual Access Token** fallback is also available. Qichacha additionally supports API-key mode.

![One-click OAuth2 authorization and the manual-token fallback](/docs-assets/connectors/en/S-connectors-04-oauth.png)

Authorization uses a real browser flow. Test environments and manual tokens are scoped to the current connector, and secret fields are not revealed after saving.

### Plain HTTP OpenAPI

These connectors call their HTTPS JSON/REST services directly in the browser, without a Python gateway or local CLI. Configuration fields, credential guidance, outbound-address restrictions, and timeouts follow each service's actual requirements.

![Service-address and credential configuration for a plain HTTP connector](/docs-assets/connectors/en/S-connectors-05-http-adapter.png)

No local conversion service is installed. Entries requiring unsupported local CLI, stdio, or IMAP dependencies are excluded from the current browser catalog.

## WeLink configuration and legacy MCP migration

The WeLink connector has three configuration layers: extension build defaults, current Console editing, and one-time migration of an existing MCP endpoint. Migration preserves the custom URL, transport, enablement, headers, and disabled tools while avoiding duplicate availability under both MCP and connectors.

![The WeLink connector's editable service URL and transport](/docs-assets/connectors/en/S-connectors-06-welink-config.png)

The URL is not a fixed constant. Test changes before enabling, and removing the migrated connector does not resurrect its old MCP endpoint.

WeLink tools that accept attachments can also use a reference from the current session or an earlier message. The host converts the actual bytes into the file identifier expected by the service, so the model never needs a local path.

## Choose connectors per session

When at least one connector is globally enabled in the Console, the Chatbot composer shows a connector selector. It supports search, per-entry switches, and a **Manage connectors** entry.

![The connector selector and current-session switches beside the composer](/docs-assets/connectors/en/S-connectors-07-picker.png)

Only globally enabled connectors appear. Each turn uses the intersection of session-selected and globally enabled connectors.

- A session that has never been configured follows the currently enabled set.
- Explicitly deselecting every entry disables connectors for that session.
- Selections persist with the session and do not carry into another session.
- Disabling a connector in the Console removes it from subsequent turns even if an old session still has it selected.

![Two sessions retaining independent connector selections](/docs-assets/connectors/en/S-connectors-08-session-persistence.png)

Per-session selection isolates the data sources and tool scope of different tasks.

## Troubleshooting and safety

- **The selector is missing**: enable a connector in the Console first; the selector appears only when at least one is globally enabled.
- **A tool is unavailable in this session**: check both session selection and global enablement, and use the selector's management link if needed.
- **A connection test fails**: inspect the address, transport, credentials, OAuth state, network, and current outbound policy.
- **A credential field is blank**: saved secrets are not revealed, which does not prove they are absent. Enter a new value when rotating it.
- **A service appears twice after migration**: check whether the legacy `welink-mcp-server` completed its one-time migration; current behavior deduplicates it and remembers the migration state.
- **A credential appears in a log**: stop the connector, revoke or rotate the credential, and inspect audit details. Audit entries should contain only the action, target, and structured result.
