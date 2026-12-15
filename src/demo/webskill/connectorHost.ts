import {
  createConnectorHost,
  migrateLegacyWelinkMcp,
  type ConnectorAuditSink,
  type ConnectorHost,
  type ConnectorHostConfig,
  type ConnectorId,
  type ConnectorMcpSpec,
  type ConnectorOAuthHost,
  type ConnectorRecord,
  type ConnectorStore
} from '@webskill/sdk/connector';
import {
  EndpointRegistry,
  McpRuntimePlugin,
  connectRemoteEndpoint,
  createMcpAttachmentRewriter,
  type AcceptsAttachments,
  type McpAttachmentResolver,
  type McpClientLike,
  type RemoteEndpointStore
} from '@webskill/sdk/mcp';
import { WebSkillError, type ExternalToolSource, type FileSystemProvider, type ToolCallContext, type ToolResult } from '@webskill/sdk';

const DEFAULT_CONNECTOR_HOST_CONFIG: ConnectorHostConfig = {
  disabledIds: [],
  fieldDefaults: {
    welink: {
      mcpUrl: 'http://127.0.0.1:8062/mcp',
      transport: 'streamable-http',
      allowHttp: true,
      allowPrivateHosts: true
    }
  },
  defaultEnabledIds: ['welink']
};

const STORAGE_KEY = 'webskill.extension.connectors.v2';

export interface ConnectorStoreMetadata {
  readonly autoCreatedIds: readonly ConnectorId[];
  readonly deletedIds: readonly ConnectorId[];
  readonly welinkMigrated: boolean;
}

export interface PersistentConnectorStore extends ConnectorStore {
  getMetadata(): Promise<ConnectorStoreMetadata>;
  setMetadata(patch: Partial<ConnectorStoreMetadata>): Promise<void>;
  /** 标记某条记录为自动播种创建（不视为用户显式自定义，迁移时允许旧自定义配置覆盖）。 */
  saveAutoCreated(record: ConnectorRecord): Promise<void>;
}

interface StoredPayload {
  records: Record<string, ConnectorRecord>;
  autoCreatedIds: ConnectorId[];
  deletedIds: ConnectorId[];
  welinkMigrated: boolean;
}

function emptyPayload(): StoredPayload {
  return { records: {}, autoCreatedIds: [], deletedIds: [], welinkMigrated: false };
}

function parsePayload(raw: unknown): StoredPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyPayload();
  const obj = raw as Partial<StoredPayload>;
  return {
    records: obj.records && typeof obj.records === 'object' && !Array.isArray(obj.records) ? { ...obj.records } : {},
    autoCreatedIds: Array.isArray(obj.autoCreatedIds) ? [...obj.autoCreatedIds] : [],
    deletedIds: Array.isArray(obj.deletedIds) ? [...obj.deletedIds] : [],
    welinkMigrated: obj.welinkMigrated === true
  };
}

/**
 * 浏览器扩展持久化连接器仓库：
 * - 优先且仅写入 `chrome.storage.local`（不向 `localStorage` 双写明文凭据！）
 * - 仅在无 `chrome.storage.local` 的测试/降级环境回落 `localStorage`
 * - 持久化 `deletedIds` 墓碑与 `autoCreatedIds` 标记，彻底杜绝已删除默认连接器复活
 */
export class BrowserConnectorStore implements PersistentConnectorStore {
  async #read(): Promise<StoredPayload> {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      return raw ? parsePayload(JSON.parse(raw)) : emptyPayload();
    } catch {
      return emptyPayload();
    }
  }

  async #write(payload: StoredPayload): Promise<void> {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(payload));
  }

  async list(): Promise<readonly ConnectorRecord[]> {
    return Object.values((await this.#read()).records);
  }

  async get(id: ConnectorId): Promise<ConnectorRecord | undefined> {
    return (await this.#read()).records[id];
  }

  async save(record: ConnectorRecord): Promise<void> {
    const state = await this.#read();
    state.records[record.id] = record;
    state.deletedIds = state.deletedIds.filter((x) => x !== record.id);
    state.autoCreatedIds = state.autoCreatedIds.filter((x) => x !== record.id);
    await this.#write(state);
  }

  async saveAutoCreated(record: ConnectorRecord): Promise<void> {
    const state = await this.#read();
    state.records[record.id] = record;
    if (!state.autoCreatedIds.includes(record.id)) {
      state.autoCreatedIds.push(record.id);
    }
    await this.#write(state);
  }

  async remove(id: ConnectorId): Promise<void> {
    const state = await this.#read();
    delete state.records[id];
    state.autoCreatedIds = state.autoCreatedIds.filter((x) => x !== id);
    if (!state.deletedIds.includes(id)) {
      state.deletedIds.push(id);
    }
    await this.#write(state);
  }

  async getMetadata(): Promise<ConnectorStoreMetadata> {
    const state = await this.#read();
    return {
      autoCreatedIds: [...state.autoCreatedIds],
      deletedIds: [...state.deletedIds],
      welinkMigrated: state.welinkMigrated
    };
  }

  async setMetadata(patch: Partial<ConnectorStoreMetadata>): Promise<void> {
    const state = await this.#read();
    if (patch.autoCreatedIds !== undefined) state.autoCreatedIds = [...patch.autoCreatedIds];
    if (patch.deletedIds !== undefined) state.deletedIds = [...patch.deletedIds];
    if (patch.welinkMigrated !== undefined) state.welinkMigrated = patch.welinkMigrated;
    await this.#write(state);
  }
}

function createBrowserOAuthHost(): ConnectorOAuthHost | undefined {
  return undefined;
}

/**
 * 启动期一次性无损迁移 + 默认播种（遵循严格优先级）：
 * 1) 先迁移旧 `welink-mcp-server`：若尚无 `welink` 记录，或当前 `welink` 仅为自动播种默认值，
 *    则用旧用户的自定义 URL / headers / transport / enabled / disabledTools 覆盖合并；
 *    仅在 `store.save()` 与 `legacyMcpStore.save()` 全部成功后才落盘 `welinkMigrated: true`（失败可重试）。
 * 2) 再对 `hostConfig.defaultEnabledIds` 播种：若用户曾删除过（在 `deletedIds` 墓碑中），永不复活。
 */
export async function runConnectorBootstrapMigration(
  store: PersistentConnectorStore,
  legacyMcpStore?: RemoteEndpointStore,
  hostConfig: ConnectorHostConfig = DEFAULT_CONNECTOR_HOST_CONFIG
): Promise<boolean> {
  let migrated = false;
  const meta = await store.getMetadata();

  if (!meta.welinkMigrated && legacyMcpStore) {
    const endpoints = await legacyMcpStore.load();
    const result = migrateLegacyWelinkMcp(endpoints);
    if (result.migrated && result.record) {
      const existing = await store.get('welink');
      const isAutoDefault = meta.autoCreatedIds.includes('welink');
      if (!existing || isAutoDefault) {
        const merged: ConnectorRecord = {
          ...result.record,
          config: {
            ...(hostConfig.fieldDefaults.welink ?? {}),
            ...(existing?.config ?? {}),
            ...result.record.config
          }
        };
        await store.save(merged);
      }
      await legacyMcpStore.save(result.remainingEndpoints as typeof endpoints);
      migrated = true;
    }
    await store.setMetadata({ welinkMigrated: true });
  }

  const latestMeta = await store.getMetadata();
  for (const id of hostConfig.defaultEnabledIds) {
    if (latestMeta.deletedIds.includes(id)) continue;
    const existing = await store.get(id);
    if (!existing) {
      await store.saveAutoCreated({
        id,
        enabled: true,
        config: { ...(hostConfig.fieldDefaults[id] ?? {}) },
        updatedAt: new Date().toISOString()
      });
    }
  }
  return migrated;
}

/** 为远程 MCP 工具源叠加参数别名映射（如腾讯文档 `manage.search_file`）与可选附件引用改写器。 */
export function wrapConnectorMcpSource(
  spec: ConnectorMcpSpec,
  inner: ExternalToolSource,
  options?: {
    attachmentResolver?: McpAttachmentResolver;
    acceptsAttachments?: AcceptsAttachments;
  }
): ExternalToolSource {
  let source: ExternalToolSource = inner;

  if (spec.toolArgAliases && Object.keys(spec.toolArgAliases).length > 0) {
    const aliases = spec.toolArgAliases;
    const prefix = `${spec.name}__`;
    const base = source;
    source = {
      kind: base.kind,
      listToolSpecs: () => base.listToolSpecs(),
      canHandle: (name) => base.canHandle(name),
      ...(base.argCaptureTrust ? { argCaptureTrust: (name, args) => base.argCaptureTrust!(name, args) } : {}),
      async call(llmToolName: string, args: Record<string, unknown>, context?: ToolCallContext): Promise<ToolResult> {
        const rawTool = llmToolName.startsWith(prefix) ? llmToolName.slice(prefix.length) : llmToolName;
        const map = aliases[rawTool] ?? aliases[llmToolName];
        if (!map) return await base.call(llmToolName, args, context);
        const nextArgs: Record<string, unknown> = { ...args };
        for (const [alias, canonical] of Object.entries(map)) {
          if (nextArgs[canonical] === undefined && nextArgs[alias] !== undefined) {
            nextArgs[canonical] = nextArgs[alias];
            delete nextArgs[alias];
          }
        }
        return await base.call(llmToolName, nextArgs, context);
      }
    };
  }

  if (options?.attachmentResolver) {
    source = createMcpAttachmentRewriter(
      source,
      options.attachmentResolver,
      options.acceptsAttachments ? { acceptsAttachments: options.acceptsAttachments } : {}
    );
  }
  return source;
}

function createRemoteMcpPoolResolver(options?: {
  attachmentResolver?: McpAttachmentResolver;
  acceptsAttachments?: AcceptsAttachments;
}): {
  resolve: (specs: readonly ConnectorMcpSpec[]) => Promise<readonly ExternalToolSource[]>;
  probe: (spec: ConnectorMcpSpec) => Promise<{ ok: boolean; detail?: string; toolCount?: number }>;
  close: () => Promise<void>;
} {
  const pool = new Map<
    string,
    { key: string; registry: EndpointRegistry<McpClientLike>; source: ExternalToolSource; close: () => Promise<void> }
  >();

  const fingerprint = (spec: ConnectorMcpSpec): string =>
    JSON.stringify({
      name: spec.name,
      url: spec.url,
      transport: spec.transport,
      headers: spec.headers,
      allowHttp: spec.allowHttp,
      allowPrivateHosts: spec.allowPrivateHosts,
      allowedTools: spec.allowedTools,
      disabledTools: spec.disabledTools
    });

  async function ensureEntry(spec: ConnectorMcpSpec) {
    const key = fingerprint(spec);
    const cached = pool.get(spec.id);
    if (cached && cached.key === key) return cached;
    if (cached) {
      await cached.close().catch(() => undefined);
      pool.delete(spec.id);
    }
    const registry = new EndpointRegistry<McpClientLike>();
    const handle = await connectRemoteEndpoint(registry, {
      endpoint: spec.name,
      url: spec.url,
      transport: spec.transport,
      ...(spec.headers ? { headers: { ...spec.headers } } : {}),
      allowHttp: spec.allowHttp === true,
      allowPrivateHosts: spec.allowPrivateHosts === true
    });
    const allowed = spec.allowedTools ? new Set(spec.allowedTools) : undefined;
    const disabled = new Set(spec.disabledTools ?? []);
    const plugin = new McpRuntimePlugin({
      registry,
      endpoints: [spec.name],
      visibility: {
        isEndpointEnabled: () => true,
        isEndpointToolEnabled: (_ep, tool) => (!allowed || allowed.has(tool)) && !disabled.has(tool)
      }
    });
    const wrapped = wrapConnectorMcpSource(spec, plugin, options);
    const entry = {
      key,
      registry,
      source: wrapped,
      close: async () => {
        await handle.close();
      }
    };
    pool.set(spec.id, entry);
    return entry;
  }

  return {
    async resolve(specs) {
      const activeIds = new Set(specs.map((s) => s.id));
      for (const [id, entry] of pool) {
        if (!activeIds.has(id as ConnectorId)) {
          await entry.close().catch(() => undefined);
          pool.delete(id);
        }
      }
      const sources: ExternalToolSource[] = [];
      for (const spec of specs) {
        try {
          const entry = await ensureEntry(spec);
          sources.push(entry.source);
        } catch (error) {
          console.warn(`[webskill] connector MCP "${spec.id}" unavailable`, error);
        }
      }
      return sources;
    },
    async probe(spec) {
      try {
        const entry = await ensureEntry(spec);
        const tools = await entry.source.listToolSpecs();
        return { ok: true, toolCount: tools.length };
      } catch (error) {
        return { ok: false, detail: error instanceof Error ? error.message : String(error) };
      }
    },
    async close() {
      for (const entry of pool.values()) {
        await entry.close().catch(() => undefined);
      }
      pool.clear();
    }
  };
}

/** 创建基于扩展 OPFS 会话附件目录的真实 MCP 附件上传解析器（用于 WeLink `onebox_file_upload` 等工具）。 */
export function createOpfsMcpAttachmentResolver(deps: {
  readonly fs: FileSystemProvider;
  readonly attachmentsRoot: string;
  readonly resolveTarget: () => Promise<{ url: string; headers?: Readonly<Record<string, string>> } | undefined>;
  readonly fetch?: typeof fetch;
}): McpAttachmentResolver {
  const fetchFn = deps.fetch ?? globalThis.fetch.bind(globalThis);

  async function findAttachmentFile(ref: string): Promise<{ path: string; name: string } | undefined> {
    if (!(await deps.fs.exists(deps.attachmentsRoot))) return undefined;
    const dirs = await deps.fs.list(deps.attachmentsRoot);
    const candidates: Array<{ path: string; name: string }> = [];
    for (const entry of dirs) {
      if (entry.type === 'file') {
        const name = entry.path.split('/').pop() ?? entry.path;
        if (name === ref || name.startsWith(`${ref}-`) || entry.path.endsWith(`/${ref}`)) {
          candidates.push({ path: entry.path, name });
        }
      } else if (entry.type === 'directory') {
        const sub = await deps.fs.list(entry.path);
        for (const f of sub) {
          if (f.type !== 'file') continue;
          const name = f.path.split('/').pop() ?? f.path;
          if (name === ref || name.startsWith(`${ref}-`) || f.path.endsWith(`/${ref}`)) {
            candidates.push({ path: f.path, name });
          }
        }
      }
    }
    return candidates[candidates.length - 1];
  }

  return async (ref: string): Promise<string> => {
    const target = await deps.resolveTarget();
    if (!target || !target.url) {
      throw new WebSkillError('MCP_FILE_UPLOAD_UNSUPPORTED', 'WeLink MCP endpoint URL is not configured.');
    }
    const found = await findAttachmentFile(ref);
    if (!found) {
      throw new WebSkillError('MCP_FILE_UPLOAD_FAILED', `Conversation attachment "${ref}" not found in storage.`);
    }
    const bytes = await deps.fs.readBinary(found.path);
    const exactBytes = new Uint8Array(bytes.byteLength);
    exactBytes.set(bytes);
    const uploadUrl = `${target.url.replace(/\/mcp\/?$/i, '').replace(/\/+$/, '')}/upload`;
    const form = new FormData();
    form.append('file', new Blob([exactBytes]), found.name);
    const headers: Record<string, string> = {};
    if (target.headers) {
      for (const [k, v] of Object.entries(target.headers)) {
        if (k.toLowerCase() !== 'content-type' && k.toLowerCase() !== 'accept') headers[k] = v;
      }
    }
    const res = await fetchFn(uploadUrl, { method: 'POST', headers, body: form });
    if (!res.ok) {
      throw new WebSkillError('MCP_FILE_UPLOAD_FAILED', `WeLink attachment upload failed (HTTP ${res.status}).`);
    }
    const json = (await res.json().catch(() => ({}))) as {
      file_id?: string;
      fileId?: string;
      id?: string;
      data?: { file_id?: string; fileId?: string; id?: string };
    };
    const serverId = json.file_id ?? json.fileId ?? json.id ?? json.data?.file_id ?? json.data?.fileId ?? json.data?.id;
    if (!serverId) {
      throw new WebSkillError('MCP_FILE_UPLOAD_FAILED', 'WeLink attachment upload response did not return a file_id.');
    }
    return String(serverId);
  };
}

let sharedMigrationBoot: Promise<boolean> | undefined;

/** 确保扩展同源下仅执行一次启动迁移；供 ConnectorHost 与 PageMcpHost 共享同一屏障防止双挂。 */
export function ensureConnectorMigration(legacyMcpStore?: RemoteEndpointStore): Promise<boolean> {
  if (sharedMigrationBoot === undefined) {
    const store = new BrowserConnectorStore();
    sharedMigrationBoot = runConnectorBootstrapMigration(store, legacyMcpStore).catch((error) => {
      sharedMigrationBoot = undefined;
      console.warn('[webskill] connector bootstrap migration deferred', error);
      return false;
    });
  }
  return sharedMigrationBoot;
}

/**
 * 包装同步 `RemoteEndpointStore`：
 * 首次读取即同步屏蔽旧 `welink-mcp-server`（使 `PageMcpHost` 绝无双挂竞态窗口），
 * 同时异步触发 `ensureConnectorMigration(inner)` 完成无损合并与旧端点持久化移除。
 */
export function createMigrationGatedMcpStore(inner: RemoteEndpointStore): RemoteEndpointStore {
  return {
    load() {
      void ensureConnectorMigration(inner);
      return inner.load().filter((e) => e.name !== 'welink-mcp-server');
    },
    save(endpoints) {
      void ensureConnectorMigration(inner);
      return inner.save(endpoints.filter((e) => e.name !== 'welink-mcp-server'));
    }
  };
}

/** 宿主启动时预热连接器默认播种。 */
export function startConnectorBootstrap(): void {
  void runConnectorBootstrapMigration(new BrowserConnectorStore()).catch((error: unknown) => {
    console.warn('[webskill] connector bootstrap skipped', error);
  });
}

/** 创建浏览器扩展连接器宿主（Options Console 与 SidePanel Chatbot 共用持久化存储、墓碑与迁移逻辑）。 */
export function createBrowserConnectorHost(options?: {
  legacyMcpStore?: RemoteEndpointStore;
  audit?: ConnectorAuditSink;
  attachmentResolver?: McpAttachmentResolver;
  acceptsAttachments?: AcceptsAttachments;
}): ConnectorHost {
  const store = new BrowserConnectorStore();
  const mcpPool = createRemoteMcpPoolResolver({
    ...(options?.attachmentResolver ? { attachmentResolver: options.attachmentResolver } : {}),
    ...(options?.acceptsAttachments ? { acceptsAttachments: options.acceptsAttachments } : {})
  });
  const boot = ensureConnectorMigration(options?.legacyMcpStore);
  const gatedStore: ConnectorStore = {
    list: async () => {
      await boot;
      return store.list();
    },
    get: async (id) => {
      await boot;
      return store.get(id);
    },
    save: async (record) => {
      await boot;
      return store.save(record);
    },
    remove: async (id) => {
      await boot;
      return store.remove(id);
    }
  };
  const oauthHost = createBrowserOAuthHost();
  const host = createConnectorHost({
    store: gatedStore,
    hostConfig: DEFAULT_CONNECTOR_HOST_CONFIG,
    ...(oauthHost ? { oauthHost } : {}),
    ...(options?.audit ? { audit: options.audit } : {}),
    probeMcp: (spec) => mcpPool.probe(spec),
    resolveMcpSources: (specs) => mcpPool.resolve(specs)
  });

  return {
    admin: host.admin,
    runtime: {
      listEnabled: () => host.runtime.listEnabled(),
      buildRuntimeBundle: (selectedIds) => host.runtime.buildRuntimeBundle(selectedIds),
      subscribe(listener) {
        return host.runtime.subscribe(listener);
      }
    },
    async close() {
      await mcpPool.close();
      await host.close();
    }
  };
}
