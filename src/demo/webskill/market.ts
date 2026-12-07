import {
  createHttpSkillMarketFacade,
  parseMarketConfig,
  type MarketCredentialProvider,
  type SkillMarketFacade,
  type SkillMarketSourceId,
} from "@webskill/console";
import { WEBSKILL_MARKET_CONFIG } from "virtual:webskill-market-config";
import { RUNTIME_CONFIG_STORAGE_KEY } from "./runtime";
import { loadRuntimeConfigSync } from "./configDefaults";

export function createMarketCredentials(): MarketCredentialProvider {
  const replacements = new Map<string, string>();
  return {
    async publishToken(sourceId) {
      // 与独立市场内网默认值一致；它不是用户秘密，也不需要逐用户申请。
      return replacements.get(sourceId) ?? "sk-1234";
    },
    clear(sourceId) {
      const zh =
        loadRuntimeConfigSync(RUNTIME_CONFIG_STORAGE_KEY).appearance.locale ===
        "zh";
      const issued = window.prompt(
        zh
          ? `市场 ${sourceId} 的发布 token`
          : `Publishing token for ${sourceId}`,
      );
      replacements.set(sourceId, issued?.trim() ?? "");
    },
  };
}

export function createDirectSkillMarket(): SkillMarketFacade {
  const storageKey = `${RUNTIME_CONFIG_STORAGE_KEY}.market-source`;
  let selected: SkillMarketSourceId | undefined;
  return createHttpSkillMarketFacade({
    config: parseMarketConfig(WEBSKILL_MARKET_CONFIG),
    selectionStore: {
      read() {
        try {
          return localStorage.getItem(storageKey) || selected;
        } catch {
          return selected;
        }
      },
      write(value) {
        selected = value;
        try {
          localStorage.setItem(storageKey, value);
        } catch {
          // 来源选择不是凭据；存储被禁用时保留当前页面内的选择即可。
        }
      },
    },
    remoteUrlPolicy: () =>
      loadRuntimeConfigSync(RUNTIME_CONFIG_STORAGE_KEY).sandbox.remoteUrl,
    credentials: createMarketCredentials(),
    onSourceFallback: (requested, fallback) => {
      const zh =
        loadRuntimeConfigSync(RUNTIME_CONFIG_STORAGE_KEY).appearance.locale ===
        "zh";
      window.alert(
        zh
          ? `已保存的市场 ${requested} 不可用，已切换到 ${fallback}。`
          : `The saved market ${requested} is unavailable. Switched to ${fallback}.`,
      );
    },
  });
}
