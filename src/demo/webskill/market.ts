import {
  createHttpSkillMarketFacade,
  parseMarketConfig,
  type SkillMarketFacade,
  type SkillMarketSourceId,
} from "@webskill/console";
import { IndexedDbPublisherIdentityStore } from "@webskill/sdk/browser";
import { WEBSKILL_MARKET_CONFIG } from "virtual:webskill-market-config";
import { RUNTIME_CONFIG_STORAGE_KEY } from "./runtime";
import { loadRuntimeConfigSync } from "./configDefaults";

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
    identityStore: new IndexedDbPublisherIdentityStore(),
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
