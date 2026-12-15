import { BUILTIN_FACTORIES, createChannelHost } from "@webskill/sdk/channel";
import type {
  ChannelDriverFactory,
  ChannelHost,
  ChannelKind,
  ChannelStore,
} from "@webskill/sdk/channel";
import { LocalStorageChannelStore } from "./channelStore";

export interface WebSkillChannelHostOptions {
  enabledKinds?: readonly ChannelKind[];
  store?: ChannelStore;
  resume?: boolean;
}

const ENABLED_CHANNEL_KINDS = ["weixin", "welink", "qq", "wecom", "feishu", "yuanbao", "dingtalk", "telegram", "discord", "mqtt"] as const;

function channelFactories(): readonly ChannelDriverFactory[] {
  return BUILTIN_FACTORIES;
}

export async function createWebSkillChannelHost(
  options: WebSkillChannelHostOptions = {},
): Promise<ChannelHost> {
  const host = createChannelHost({
    store: options.store ?? new LocalStorageChannelStore(),
    enabledKinds: options.enabledKinds ?? ENABLED_CHANNEL_KINDS,
    factories: channelFactories(),
  });
  if (options.resume !== false) {
    for (const instance of await host.admin.list()) {
      if (!instance.enabled) continue;
      try {
        await host.admin.start(instance.id);
      } catch (error) {
        console.warn("[webskill] channel resume failed", instance.id, error);
      }
    }
  }
  return host;
}
