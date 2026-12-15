import { BUILTIN_FACTORIES, createChannelHost } from "@webskill/sdk/channel";
import type {
  ChannelDriverFactory,
  ChannelHost,
  ChannelKind,
  ChannelStore,
} from "@webskill/sdk/channel";
import {
  ENABLED_CHANNEL_KINDS,
  WELINK_GATEWAY_URL,
} from "virtual:webskill-channel-config";
import { LocalStorageChannelStore } from "./channelStore";

export interface WebSkillChannelHostOptions {
  enabledKinds?: readonly ChannelKind[];
  store?: ChannelStore;
  resume?: boolean;
}

function channelFactories(): readonly ChannelDriverFactory[] {
  if (WELINK_GATEWAY_URL === undefined) return BUILTIN_FACTORIES;
  return BUILTIN_FACTORIES.map((factory) => {
    if (factory.kind !== "welink") return factory;
    return {
      ...factory,
      descriptor: {
        ...factory.descriptor,
        fields: factory.descriptor.fields.map((field) =>
          field.key === "gatewayUrl"
            ? { ...field, defaultValue: WELINK_GATEWAY_URL }
            : field,
        ),
      },
    };
  });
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
