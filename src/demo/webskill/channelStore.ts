import type { ChannelStore, ChannelStoreRecord } from "@webskill/sdk/channel";

const STORE_KEY = "octop.webskill.channels.records";

function isRecord(value: unknown): value is ChannelStoreRecord {
  return (
    value !== null &&
    typeof value === "object" &&
    "instance" in value &&
    (value as { instance?: unknown }).instance !== null &&
    typeof (value as { instance?: unknown }).instance === "object"
  );
}

export class LocalStorageChannelStore implements ChannelStore {
  private queue: Promise<unknown> = Promise.resolve();

  private async load(): Promise<ChannelStoreRecord[]> {
    const raw = globalThis.localStorage?.getItem(STORE_KEY);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isRecord) : [];
    } catch {
      return [];
    }
  }

  private async save(records: readonly ChannelStoreRecord[]): Promise<void> {
    globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(records));
  }

  private serial<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  list(): Promise<readonly ChannelStoreRecord[]> {
    return this.serial(() => this.load());
  }

  get(id: string): Promise<ChannelStoreRecord | undefined> {
    return this.serial(async () =>
      (await this.load()).find((record) => record.instance.id === id),
    );
  }

  create(record: ChannelStoreRecord): Promise<void> {
    return this.serial(async () => {
      const records = await this.load();
      if (records.some((item) => item.instance.id === record.instance.id)) {
        throw new Error(`Channel ${record.instance.id} already exists`);
      }
      records.push(record);
      await this.save(records);
    });
  }

  update(id: string, patch: Partial<ChannelStoreRecord>): Promise<void> {
    return this.serial(async () => {
      const records = await this.load();
      const index = records.findIndex((record) => record.instance.id === id);
      if (index < 0) throw new Error(`Channel ${id} not found`);
      records[index] = { ...records[index]!, ...patch };
      await this.save(records);
    });
  }

  remove(id: string): Promise<void> {
    return this.serial(async () => {
      const records = (await this.load()).filter(
        (record) => record.instance.id !== id,
      );
      await this.save(records);
    });
  }
}
