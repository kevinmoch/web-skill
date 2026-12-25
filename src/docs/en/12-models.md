# Choosing a Model

Which model answers you is your own choice: switch per session, effective on the spot. This chapter covers where to switch, where each model's tool and image settings are configured, and how the interface prompts you when no model is configured or a model is unavailable.

## What you can do

- Switch models per session in the input area, effective on the spot, no new session needed
- Check a model's tool and image settings on the Console's LLM page
- Know what switching models affects and what it doesn't
- Recognize the demo model, and know its answers can't be taken as conclusions
- When no model is configured or an entry is greyed out, know where to go

## Where to switch models

Among the row of entries at the bottom of the input area there's a **Model** button; the button shows the name of the model this session is using. Click it open for the model menu: the checked one is the current one; click another to switch immediately.

![The model menu expanded: the available models listed, the current one checked, unavailable entries greyed out](/docs-assets/models/en/S-models-01-menu.png)

The switch only takes effect for the current session, and no page refresh is needed either. Three boundaries to know up front:

- Switch to another session and it may be using another model; **new sessions use the default**.
- Switching models here **doesn't change the global default**; the default is set on the LLM page of the Console's [Connections](#/docs/console-connections) group.
- The menu's model list also comes from the LLM page: rename entries or add and remove them there, and the menu follows on the spot.

The bottom-right corner of every assistant message marks the name of the model that produced it — even paging back through old sessions you can tell which one was in use at the time.

## Where tool and image capabilities are configured

The old "Model capabilities" badges in the composer were removed in 0.41.0. Check the model's settings on the Console's LLM page: **Supports tool calling** turns tool use on or off for ordinary model entries, and **Supports image input** controls whether you can attach images.

A tool is one concrete action the assistant can perform, like "read the requirement list" or "navigate to a page"; a skill is a packaged "instruction manual for doing something" — install it and the assistant can do that thing. **When a model cannot call tools, the assistant cannot call skills, read pages, or act on pages either — plain chat only.** When the assistant suddenly stops calling skills or reading pages, check the model's tool setting first.

For the Chrome built-in model, tool calling is decided at runtime: the browser Prompt API probe must report native tool use as available, and the entry's tool preference must not be off (new entries default to auto). The LLM page shows the concrete availability reason and whether native tools are enabled. Unavailable states keep the model in plain chat.

Images are separate from tools. When the current model does not accept images, manual image attachments are blocked with "the selected model does not accept images" — switch to a model whose **Supports image input** is on. This only blocks images you upload by hand; images the assistant runs into while reading documents still have the vision-delegation path (the next section). For more on images and attachments, see [Attachments, Images, Voice, and Camera](#/docs/attachments).

## What to do when the model can't see images (vision delegation)

Picking a model without image input doesn't mean images inside documents become unreadable. When the assistant runs into an image while reading a document, it hands the image to **the first connection in the model list that supports images**, asking it to describe the image in text, and the recognized text comes back to the current model to keep working with — this hand-off is called vision delegation. While recognition runs, the call in the run area shows progress next to it: "Reading images {done}/{total}".

The first time images are about to be forwarded, a notice card pops up titled "Send images to another model?": the card states which connection the images would go to (name and address both shown) — which means they may go to another model vendor; for where data goes, see [Privacy and Where Your Data Goes](#/docs/privacy). Your choices:

- Click **Allow** and this batch of images goes over for recognition. You can check "Don't ask again in this conversation", after which images met later in this conversation go straight over.
- Click **Deny** and nothing is sent at all — the assistant treats this turn as if it hadn't seen the images and carries on as usual; and it won't ask again this session.

A few boundaries to know:

- Who it delegates to is decided by the order of the model list in the Console: the first connection that supports images is the recognizer. The order can be adjusted by dragging — the action hint next to an entry reads, verbatim, `Move {label} — drag, or press the up and down arrow keys` — see [Connections](#/docs/console-connections).
- When recognition fails, it says so — for example that an image wasn't read because image recognition glitched — it won't pretend to have seen it.
- Vision delegation only covers images the assistant reads. Images you upload by hand don't take this path: when the current model can't see images, the upload entry blocks them outright with the prompt "the selected model does not accept images" — you still have to switch models before sending images; see [Attachments, Images, Voice, and Camera](#/docs/attachments).

## What happens with no model configured

When there's not a single usable model, clicking send (or clicking the **Model** button) doesn't start a conversation — it pops up a guide titled "**No model configured**": A large language model has not been configured yet. Configure one on the model settings page before chatting. Click **Configure model** and you jump to the LLM page of the Console's [Connections](#/docs/console-connections) group.

![The "No model configured" guide, with the entry to configure one](/docs-assets/models/en/S-models-03-no-model.png)

The other situation is **an entry in the menu being greyed out and unselectable**: hovering over it shows "Not usable: this entry has no API key or base URL. Configure it in the console." — go to the LLM page and complete it, or delete it.

## The demo model

When no real model is connected at all, the assistant is answered by the built-in **Demo model**: replies are demo text, marked "Demo model". It's what makes the Demo site work out of the box — you can start chatting before you've configured any model.

- **What it's for**: walk the full conversation flow without filling in any key. It isn't connected to a real model service and makes no network requests.
- **Its limits**: demo text doesn't mean it really read your data and pages — the content is only good for getting familiar with the interface, not for conclusions. To get real work out of it, configure a real model on the LLM page.

Seeing the "Demo model" mark means this answer is only a demo.

## What switching a model affects

- **Capabilities and style.** Tool and image settings follow the current model; different models also answer with different styles and speeds. Asking the same question with another model and getting a different answer is normal.
- **It only affects the answers that come after.** Answers already produced don't change, and the model marks on the messages stay.
- **It doesn't touch the global default.** Switching models in a session is temporary; new sessions still use the default.

## The browser's built-in AI

When adding a model, besides OpenAI-compatible / Anthropic / Google, the providers include a **Chrome built-in (experimental)** option. The interface describes it as: "Runs entirely on this device through the browser Prompt API. No endpoint or API key is needed." — chatting sends no model requests to any server.

What to know about the browser's built-in AI:

- Tool calling is **decided at runtime**. It needs a Chrome build with the Prompt API tool-use and session-backend features enabled, a successful capability probe, and the entry's tool preference not off (new entries default to auto). The LLM page shows the concrete reason and whether native tools are enabled; if they are unavailable, the assistant stays in plain chat. It does not accept image input.
- It is only offered in Chromium-based browsers, and the corresponding flags and model download must be ready. When it isn't ready, the LLM page spells out the concrete reason (for example "The on-device model is not ready yet. Chrome has to finish downloading it first."), and the entry in the menu is greyed out — unselectable, rather than erroring after you select it.

## Web version vs. extension version

The model menu, model settings, and configuration entry are the same in both. The only difference comes from the browser's built-in AI option: it requires a Chromium engine — the extension version runs on Chrome, so it's naturally satisfied; the web version depends on which browser you open it in.

## When something goes wrong

- **The assistant suddenly stops calling skills and reading pages, and only chats.** Check on the Console's LLM page whether the current model's **Supports tool calling** is on; switch to another model or turn it on. For the Chrome built-in model, check the Prompt API capability result and its tool preference.
- **The entry you want is greyed out.** Hover to see the cause: missing API key or base URL — complete it on the LLM page; a greyed-out Chrome built-in option means the browser side isn't ready — handle it by the concrete reason written on the LLM page.
- **"No model configured" pops up when sending.** Click **Configure model** to go to the LLM page and add a model; for how to fill in the address and key, see [Connections](#/docs/console-connections).
- **Images won't go out, with the prompt "the selected model does not accept images".** Switch to a model with **Images**; if it still fails after switching, check the multimodal toggle in settings — see [Attachments, Images, Voice, and Camera](#/docs/attachments).
