# Channels: Working from Messaging Platforms

Channels connect WeChat, WeLink, and other messaging platforms to the assistant. You send a message on the platform, the extension hands it to the current Agent, and the assistant replies. Channel transport runs in the extension background process, while the Agent still executes in the side panel.

## What you can do

- View, configure, enable, disable, test, and remove channels.
- Bind WeChat with a QR code, or enter credentials and addresses for WeLink and other platforms.
- Restrict allowed senders and decide whether a channel receives full tool capabilities.
- Distinguish transport connection from Agent availability, and inspect offline queues and failures.
- Continue a channel conversation in Chatbot and send the final answer back to the originating platform; deleting a session removes its binding.

## The current 10 channel kinds

Open **Console → Connections → Channels**. The current catalog contains:

| Channel | Binding or transport | Usage note |
| --- | --- | --- |
| WeChat | iLink QR login and long polling | The QR creator forms the initial allowed scope; additional senders can be configured |
| WeLink | Gateway address + AK/SK + WebSocket | Credentials come from the WeLink assistant-creation flow; streaming replies are supported |
| QQ | QQ Open Platform credentials + HTTPS/WebSocket | Uses current bot credentials and permissions |
| WeCom | WeCom intelligent-bot WebSocket | No public callback address is required |
| Feishu | Feishu long connection and REST replies | Requires open-platform app credentials and bot capabilities |
| Yuanbao | Yuanbao Bot HTTP/WebSocket | Uses the platform's corresponding bot credentials |
| DingTalk | Stream Mode WebSocket | Uses the current DingTalk bot/application configuration |
| Telegram | Bot API long polling | Folded under More channels by default; no browser-ineffective proxy field |
| Discord | Discord Gateway + REST | Folded under More channels by default; uses the current bot token and intent permissions |
| MQTT | MQTT over WebSocket | Only `ws://` / `wss://`; raw `tcp://` / `tls://` is unsupported |

![The channel catalog: WeLink, WeChat, QQ, WeCom, Feishu, Yuanbao, DingTalk, and MQTT](/docs-assets/channels/en/S-channels-01-grid.png)

Each card has independent configuration, status, and enablement. Branding and descriptions identify the platform without implying a live connection.

Telegram and Discord remain under **More channels** until configured, then stay visible. MQTT uses WebSocket only, and every other platform exposes fields appropriate to its actual protocol.

![Telegram and Discord after expanding More channels](/docs-assets/channels/en/S-channels-02-more.png)

Collapsing organizes the interface without affecting configured channels.

## WeChat: bind with a QR code

1. Click **Configure** on the WeChat card.
2. Generate a QR code in the drawer and complete the scan and confirmation in WeChat.
3. A successful bind creates and enables a channel instance; the card reports real transport and Agent states.
4. Send a text message from an allowed contact. With the side panel online, it creates a session and replies.

![WeChat's QR-binding interface](/docs-assets/channels/en/S-channels-03-wechat-qr.png)

A QR code belongs to the current binding flow and expires. Generate a fresh one after expiry or authentication failure, and never publish a usable QR code. These screenshots come from the real QR-generation flow, with the entire QR area obscured to illustrate the interface safely.

One contact keeps context across turns, while different contacts receive separate sessions. Messages from one contact are serialized, different sessions can run in parallel, and duplicate delivery does not produce duplicate replies.

## WeLink: credentials, long connection, and streaming

The WeLink drawer contains **Gateway address**, **AK**, **SK**, **Allowed senders**, and **Full tool capabilities**. SK is a password field and is not revealed after saving. **Test connection** behaves according to current state:

- A running instance returns its current real status without opening a competing connection.
- A stopped instance or unsaved draft performs a real WebSocket handshake and registration.
- Address, credentials, occupation, timeout, and network problems produce actionable reasons; when the browser cannot see handshake HTTP details, the interface does not invent an authentication failure.

![WeLink gateway, AK/SK, allowlist, and full-capability configuration](/docs-assets/channels/en/S-channels-04-welink-credentials.png)

Credentials are used only in the current configuration flow; screenshots and audit records must never contain SK.

WeLink supports incremental replies, tool-hint bubbles, and a strict terminal state; WeChat currently focuses on final-text replies. Their offline and reconnect semantics differ:

| Dimension | WeChat | WeLink |
| --- | --- | --- |
| Inbound | Long polling with cursor-based recovery | WebSocket push without a promise to replay a disconnected window |
| Reply | Final text | Delta text + final full bubble + terminal state |
| Initial allowlist | QR creator | An empty list allows senders delivered by the gateway; configure it according to the enterprise boundary |
| Reply chunking | Platform text limit | Platform text limit |
| Tool hints | Current channel behavior | Tool start/end hints are always on; reasoning is not forwarded |

## Configure another platform

Other channels reuse the same card and centered configuration dialog, with fields determined by platform protocol. For Feishu, for example, verify app credentials, bot capabilities, and event permissions before saving, testing, and enabling.

![A platform-specific channel dialog and protocol fields](/docs-assets/channels/en/S-channels-05-platform-config.png)

Only fields required by the actual platform appear, and a failed test retains an actionable reason.

MQTT accepts WebSocket addresses only. Telegram and Discord do not show HTTP-proxy controls that browsers cannot honor. A tool requiring a local CLI, custom WebSocket handshake headers, or native protocols is not presented as a browser channel merely because another product offers it.

## Connected does not mean actively replying

A card describes two kinds of state:

- **Transport**: connecting, connected, failed, degraded, recent inbound/outbound activity, reconnects, and dropped counts.
- **Agent**: side panel online, or offline with N queued messages.

![Channel connection state, Agent availability, and queue count](/docs-assets/channels/en/S-channels-06-status-queue.png)

When transport is connected but the Agent is offline, messages can queue or be dropped according to platform rules; no reply is fabricated. Opening the side panel processes the eligible queue in order.

Browser shutdown, extension suspension, and side-panel closure all affect availability. WeChat can recover with a cursor; WeLink does not promise replay for a disconnected window. Other platforms follow their own protocol and current state.

## Channel sessions and full tool capabilities

An incoming message creates a Chatbot session with its platform origin. By default, a channel can provide the same full tool capabilities as a local user. Turning off **Full tool capabilities** leaves read-only perception while page writes and interaction-dependent actions are restricted.

![A channel session and its messages for a platform contact](/docs-assets/channels/en/S-channels-07-bound-session.png)

One platform conversation binds to one Chatbot session; switching contacts never mixes their context.

When you continue that channel session directly in the side panel, the current version proactively sends the assistant's final reply back to the originating platform. This applies only to an established binding and only after a successful, nonempty final text. Failure, cancellation, session deletion, or an expired platform outbound window never appears as successful delivery. Resuming an old interrupted run does not duplicate the push.

![A side-panel channel run and its final reply returning to the original platform](/docs-assets/channels/en/S-channels-08-proactive-reply.png)

The side panel and platform share the task's final text; rich media, cards, and internal reasoning are not pushed as plain text.

## Deleting a session removes its binding

Deleting a channel-bound Chatbot session also removes its binding record. A later message from that platform creates a fresh session instead of reusing the deleted ID or repeatedly failing with a missing-file error.

![The channel-session deletion confirmation and a fresh session created by a later inbound message](/docs-assets/channels/en/S-channels-09-delete-unbind.png)

Deletion removes the local session and binding, not the platform contact or the platform's own chat history.

## When something goes wrong

- **A QR code does not appear or has expired**: generate a fresh one and check network/platform state; never reuse another person's or an expired code.
- **Connection test fails**: inspect the address, credentials, allowlist, and occupation state. One WeLink AK should not be occupied by multiple clients at once.
- **Connected but not replying**: open the side panel, check Agent availability and queue depth, and verify that the sender is allowed.
- **Page tools are unavailable**: check Full tool capabilities; writes and interactions are refused in read-only mode.
- **A message arrives after its session was deleted**: a fresh session is created by the current unbinding and recovery behavior.
- **A credential appears in a screenshot or log**: stop the channel and rotate it immediately; never include it in public docs or issue reports.
