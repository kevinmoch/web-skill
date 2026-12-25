import { WebSkillError, type FileSystemProvider } from '@webskill/sdk';
import {
  FsScheduleStore,
  createSchedulerHost,
  type ScheduleAuditWriter,
  type SchedulerAdminPort,
  type SchedulerEvent,
  type SchedulerHost,
  type SchedulerLeaderLock,
  type SchedulerRuntimePort
} from '@webskill/sdk/schedule';

interface RpcRequest {
  readonly kind: 'rpc-req';
  readonly requestId: string;
  readonly method: string;
  readonly args: readonly unknown[];
}

interface RpcResponse {
  readonly kind: 'rpc-res';
  readonly requestId: string;
  readonly ok: boolean;
  readonly result?: unknown;
  readonly error?: { readonly code?: string; readonly message: string };
}

interface BroadcastEventMessage {
  readonly kind: 'event';
  readonly event: SchedulerEvent;
}

type ChannelPacket = RpcRequest | RpcResponse | BroadcastEventMessage;

const LEASE_TTL_MS = 15_000;
const LEASE_HEARTBEAT_MS = 5_000;
const FAST_RPC_TIMEOUT_MS = 10_000;

interface LeaseRecord {
  readonly owner: string;
  readonly expiresAt: number;
}

/**
 * 浏览器跨标签页领导者锁：
 * 1) 优先用 Web Locks API（卸载自动释放），且非领导者挂起后台排队锁以便领导者关闭后自动接管；
 * 2) 无 Web Locks 时降级为 localStorage 租约锁（TTL 15s / 5s 心跳 / storage 事件监控），绝不允许多页同时为领导者。
 */
export class WebLocksLeaderLock implements SchedulerLeaderLock {
  readonly #lockName: string;
  readonly #leaseKey: string;
  readonly #onTakeover?: () => void;
  #leader = false;
  #owner?: string;
  #onLost?: () => void;
  #releaseLock?: () => void;
  #takeoverAbort?: AbortController;
  #heartbeatTimer?: ReturnType<typeof setInterval>;
  #pollTimer?: ReturnType<typeof setInterval>;
  #storageListener?: (ev: StorageEvent) => void;

  constructor(namespace: string, options?: { readonly onTakeover?: () => void }) {
    this.#lockName = `webskill.schedule.leader:${namespace}`;
    this.#leaseKey = `webskill.schedule.lease:${namespace}`;
    this.#onTakeover = options?.onTakeover;
  }

  isLeader(): boolean {
    return this.#leader;
  }

  #readLease(): LeaseRecord | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(this.#leaseKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<LeaseRecord>;
      if (typeof parsed.owner === 'string' && typeof parsed.expiresAt === 'number') {
        return { owner: parsed.owner, expiresAt: parsed.expiresAt };
      }
      return null;
    } catch {
      return null;
    }
  }

  #tryAcquireLease(owner: string): boolean {
    if (typeof localStorage === 'undefined') return true;
    const now = Date.now();
    const existing = this.#readLease();
    if (existing && existing.owner !== owner && existing.expiresAt > now) {
      return false;
    }
    try {
      const next: LeaseRecord = { owner, expiresAt: now + LEASE_TTL_MS };
      localStorage.setItem(this.#leaseKey, JSON.stringify(next));
      // 写后回读校验，降低并发竞争概率
      const verify = this.#readLease();
      return verify?.owner === owner;
    } catch {
      return false;
    }
  }

  #startLeaseMaintenance(owner: string): void {
    this.#stopLeaseTimers();
    this.#heartbeatTimer = setInterval(() => {
      if (!this.#leader) return;
      const current = this.#readLease();
      if (current && current.owner !== owner && current.expiresAt > Date.now()) {
        this.#leader = false;
        this.#stopLeaseTimers();
        this.#onLost?.();
        return;
      }
      try {
        localStorage.setItem(this.#leaseKey, JSON.stringify({ owner, expiresAt: Date.now() + LEASE_TTL_MS }));
      } catch {
        // ignore storage quota
      }
    }, LEASE_HEARTBEAT_MS);

    if (typeof window !== 'undefined') {
      this.#storageListener = (ev: StorageEvent) => {
        if (ev.key !== this.#leaseKey) return;
        const current = this.#readLease();
        if (this.#leader && current && current.owner !== owner && current.expiresAt > Date.now()) {
          this.#leader = false;
          this.#stopLeaseTimers();
          this.#onLost?.();
        }
      };
      window.addEventListener('storage', this.#storageListener);
    }
  }

  #watchLeaseForTakeover(owner: string): void {
    this.#stopLeaseTimers();
    const tryTakeover = (): void => {
      if (this.#leader || this.#owner !== owner) return;
      if (this.#tryAcquireLease(owner)) {
        this.#leader = true;
        this.#startLeaseMaintenance(owner);
        this.#onTakeover?.();
      }
    };
    this.#pollTimer = setInterval(tryTakeover, LEASE_HEARTBEAT_MS);
    if (typeof window !== 'undefined') {
      this.#storageListener = (ev: StorageEvent) => {
        if (ev.key === this.#leaseKey) tryTakeover();
      };
      window.addEventListener('storage', this.#storageListener);
    }
  }

  #stopLeaseTimers(): void {
    if (this.#heartbeatTimer !== undefined) {
      clearInterval(this.#heartbeatTimer);
      this.#heartbeatTimer = undefined;
    }
    if (this.#pollTimer !== undefined) {
      clearInterval(this.#pollTimer);
      this.#pollTimer = undefined;
    }
    if (this.#storageListener && typeof window !== 'undefined') {
      window.removeEventListener('storage', this.#storageListener);
      this.#storageListener = undefined;
    }
  }

  #waitForWebLockTakeover(): void {
    const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
    if (!locks || typeof locks.request !== 'function' || this.#takeoverAbort) return;
    const abort = new AbortController();
    this.#takeoverAbort = abort;
    void locks
      .request(this.#lockName, { signal: abort.signal }, (lock) => {
        if (!lock || abort.signal.aborted) return;
        this.#takeoverAbort = undefined;
        this.#leader = true;
        this.#onTakeover?.();
        return new Promise<void>((release) => {
          this.#releaseLock = release;
        });
      })
      .catch(() => {
        if (this.#takeoverAbort === abort) this.#takeoverAbort = undefined;
      });
  }

  async acquire(owner: string, onLost?: () => void): Promise<boolean> {
    this.#owner = owner;
    this.#onLost = onLost;
    if (this.#leader) return true;

    const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
    if (!locks || typeof locks.request !== 'function') {
      const won = this.#tryAcquireLease(owner);
      this.#leader = won;
      if (won) this.#startLeaseMaintenance(owner);
      else this.#watchLeaseForTakeover(owner);
      return won;
    }
    return new Promise<boolean>((resolve) => {
      void locks.request(this.#lockName, { ifAvailable: true }, (lock) => {
        if (!lock) {
          this.#leader = false;
          this.#waitForWebLockTakeover();
          resolve(false);
          return;
        }
        this.#leader = true;
        resolve(true);
        return new Promise<void>((release) => {
          this.#releaseLock = release;
        });
      });
    });
  }

  async release(owner: string): Promise<void> {
    this.#leader = false;
    this.#owner = undefined;
    this.#takeoverAbort?.abort();
    this.#takeoverAbort = undefined;
    this.#releaseLock?.();
    this.#releaseLock = undefined;
    this.#stopLeaseTimers();
    if (typeof localStorage !== 'undefined') {
      const current = this.#readLease();
      if (current?.owner === owner) {
        try {
          localStorage.removeItem(this.#leaseKey);
        } catch {
          // ignore
        }
      }
    }
  }
}

export interface WebSchedulerHandle {
  readonly host: SchedulerHost;
  readonly admin: SchedulerAdminPort;
  readonly runtime: SchedulerRuntimePort;
  start(): Promise<void>;
  dispose(): Promise<void>;
}

/**
 * 网页宿主（Playground）调度容器：
 * - 单命名空间跨标签页 Web Locks 互斥；
 * - 非领导者标签页经 BroadcastChannel RPC 转发所有写操作给领导者（杜绝双写 OPFS 丢更新）；
 * - 页面从后台切回可见时主动 tick()，以对账/宽限补跑应对后台标签页定时器节流。
 */
export function createWebScheduler(deps: {
  readonly fs: FileSystemProvider;
  readonly root: string;
  readonly namespace: string;
  readonly audit?: ScheduleAuditWriter;
}): WebSchedulerHandle {
  const store = new FsScheduleStore({ fs: deps.fs, root: deps.root });
  const holder: { host?: SchedulerHost } = {};
  const leaderLock = new WebLocksLeaderLock(deps.namespace, {
    onTakeover: () => {
      // 领导者标签页关闭后自动接管：重新 start() 递增 fencingToken、对账并重建闹钟
      void holder.host?.start().catch((err) => {
        console.warn('[webskill:schedule] leader takeover failed', err);
      });
    }
  });
  const host = createSchedulerHost({
    store,
    hostKind: 'web',
    leaderLock,
    ...(deps.audit ? { audit: deps.audit } : {})
  });
  holder.host = host;

  const bc =
    typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel(`webskill.schedule.sync:${deps.namespace}`)
      : undefined;
  const pendingRpc = new Map<
    string,
    { resolve: (v: unknown) => void; reject: (e: unknown) => void; timer?: ReturnType<typeof setTimeout> }
  >();
  const proxyListeners = new Set<(event: SchedulerEvent) => void>();

  // 领导者响应非领导者 RPC，并广播实时事件
  const unsubHost = host.admin.subscribe((event) => {
    for (const listener of proxyListeners) listener(event);
    if (host.isLeader && bc) {
      bc.postMessage({ kind: 'event', event } satisfies BroadcastEventMessage);
    }
  });

  if (bc) {
    bc.onmessage = (ev: MessageEvent<ChannelPacket>) => {
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.kind === 'event') {
        if (!host.isLeader) {
          for (const listener of proxyListeners) listener(msg.event);
        }
        return;
      }
      if (msg.kind === 'rpc-res') {
        const pending = pendingRpc.get(msg.requestId);
        if (!pending) return;
        if (pending.timer !== undefined) clearTimeout(pending.timer);
        pendingRpc.delete(msg.requestId);
        if (msg.ok) pending.resolve(msg.result);
        else {
          pending.reject(
            new WebSkillError(
              (msg.error?.code as ConstructorParameters<typeof WebSkillError>[0]) ?? 'SCHEDULE_UNAVAILABLE',
              msg.error?.message ?? 'Leader tab RPC failed.'
            )
          );
        }
        return;
      }
      if (msg.kind === 'rpc-req' && host.isLeader) {
        const fn = (host.admin as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[msg.method];
        if (typeof fn !== 'function') return;
        void fn(...msg.args)
          .then((result) => {
            bc.postMessage({ kind: 'rpc-res', requestId: msg.requestId, ok: true, result } satisfies RpcResponse);
          })
          .catch((err: unknown) => {
            bc.postMessage({
              kind: 'rpc-res',
              requestId: msg.requestId,
              ok: false,
              error: {
                ...(err instanceof WebSkillError ? { code: err.code } : {}),
                message: err instanceof Error ? err.message : String(err)
              }
            } satisfies RpcResponse);
          });
      }
    };
  }

  const rpcCall = <T>(method: string, args: readonly unknown[], timeoutMs = FAST_RPC_TIMEOUT_MS): Promise<T> => {
    if (host.isLeader || !bc) {
      const fn = (host.admin as unknown as Record<string, (...a: unknown[]) => Promise<T>>)[method]!;
      return fn(...args);
    }
    const requestId = `rpc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return new Promise<T>((resolve, reject) => {
      const timer =
        timeoutMs === Number.POSITIVE_INFINITY
          ? undefined
          : setTimeout(() => {
              pendingRpc.delete(requestId);
              reject(
                new WebSkillError(
                  'SCHEDULE_UNAVAILABLE',
                  `Timed out waiting (${timeoutMs}ms) for leader tab response to "${method}".`
                )
              );
            }, timeoutMs);
      pendingRpc.set(requestId, {
        resolve: resolve as (v: unknown) => void,
        reject,
        ...(timer !== undefined ? { timer } : {})
      });
      bc.postMessage({ kind: 'rpc-req', requestId, method, args } satisfies RpcRequest);
    });
  };

  const admin: SchedulerAdminPort = {
    list: () => rpcCall('list', []),
    get: (id) => rpcCall('get', [id]),
    create: (input, ctx) => rpcCall('create', [input, ctx]),
    update: (id, patch, ctx) => rpcCall('update', [id, patch, ctx]),
    setEnabled: (id, enabled, ctx) => rpcCall('setEnabled', [id, enabled, ctx]),
    remove: (id, ctx) => rpcCall('remove', [id, ctx]),
    runNow: (id, ctx) => rpcCall('runNow', [id, ctx], Number.POSITIVE_INFINITY),
    cancelRun: (id, ctx) => rpcCall('cancelRun', [id, ctx]),
    listHistory: (id, limit) => rpcCall('listHistory', [id, limit]),
    previewNextRun: (input) => host.admin.previewNextRun(input),
    getStatus: () => rpcCall('getStatus', []),
    acknowledgeNotices: (ids) => rpcCall('acknowledgeNotices', [ids]),
    subscribe: (listener) => {
      proxyListeners.add(listener);
      return () => {
        proxyListeners.delete(listener);
      };
    }
  };

  const onVisibility = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void host.tick();
    }
  };

  return {
    host,
    admin,
    runtime: host.runtime,
    async start(): Promise<void> {
      await host.start();
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisibility);
      }
    },
    async dispose(): Promise<void> {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
      unsubHost();
      bc?.close();
      await host.dispose();
    }
  };
}
