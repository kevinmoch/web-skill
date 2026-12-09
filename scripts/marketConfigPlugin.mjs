import { readFileSync } from "node:fs";

const MODULE_ID = "virtual:webskill-market-config";
const DEFAULT_CONFIG = {
  schemaVersion: 2,
  defaultSource: "skillhub",
  sources: [
    {
      id: "skillhub",
      type: "skillhub",
      label: { zh: "SkillHub.cn", en: "SkillHub.cn" },
      enabled: true,
      transport: "direct",
      baseUrl: "https://api.skillhub.cn",
      security: { profile: "governed", allowPrivateHosts: false },
    },
  ],
};

async function loadParser() {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => ({}) },
  });
  try {
    return await import("@webskill/console");
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else Reflect.deleteProperty(globalThis, "document");
  }
}

export function marketConfigModule({ file }) {
  const resolved = `\0${MODULE_ID}`;
  let config = DEFAULT_CONFIG;
  return {
    name: "webskill-market-config",
    async configResolved() {
      let raw;
      try {
        raw = readFileSync(file, "utf8");
      } catch (error) {
        if (error?.code === "ENOENT") return;
        throw error;
      }
      try {
        // Console 根入口的 Markdown 链在 Node 中需要 DOM 占位；这里只消费纯配置解析器。
        const parser = await loadParser();
        config = parser.parseMarketConfig(JSON.parse(raw));
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`Cannot load ${file}: ${reason}`, { cause: error });
      }
    },
    resolveId: (id) => (id === MODULE_ID ? resolved : undefined),
    load: (id) =>
      id === resolved
        ? `export const WEBSKILL_MARKET_CONFIG = ${JSON.stringify(config)};\n`
        : undefined,
  };
}
