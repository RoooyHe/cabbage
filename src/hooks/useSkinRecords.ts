import { useCallback, useEffect, useState } from 'react';
import { Store } from '@tauri-apps/plugin-store';
import type { LegacySkinRecord, RecordStatus, SkinRecord } from '../types';

const STORE_FILE = 'skin_records.json';
const STORE_KEY = 'records';

let storeInstance: Store | null = null;

async function getStore(): Promise<Store> {
  if (!storeInstance) {
    storeInstance = await Store.load(STORE_FILE);
  }
  return storeInstance;
}

function isLegacyRecord(record: unknown): record is LegacySkinRecord {
  return (
    typeof record === 'object' &&
    record !== null &&
    !('recordType' in record)
  );
}

function migrateLegacyStatus(
  legacy: LegacySkinRecord,
): RecordStatus {
  if (legacy.status === 'sold' || legacy.actualSellPrice !== null) {
    return 'sold';
  }
  const cooldownEnd = new Date(legacy.buyDate);
  cooldownEnd.setDate(cooldownEnd.getDate() + legacy.cooldownDays);
  if (Date.now() >= cooldownEnd.getTime()) {
    return 'sellable';
  }
  return 'cooldown';
}

function migrateRecord(legacy: LegacySkinRecord): SkinRecord {
  return {
    id: legacy.id,
    recordType: 'purchase',
    status: migrateLegacyStatus(legacy),
    category: legacy.category,
    series: '',
    name: legacy.name,
    wear: legacy.wear,
    wearValue: null,
    buyPrice: legacy.buyPrice,
    steamPrice: legacy.expectedSellPrice,
    actualSellPrice: legacy.actualSellPrice,
    cooldownDays: legacy.cooldownDays,
    buyDate: legacy.buyDate,
  };
}

function migrateRecords(records: unknown[]): SkinRecord[] {
  let migrated = false;
  const result = records.map((record) => {
    if (isLegacyRecord(record)) {
      migrated = true;
      return migrateRecord(record);
    }
    return record as SkinRecord;
  });

  if (migrated) {
    console.log('[cabbage] Migrated legacy skin records to new schema.');
  }

  return result;
}

// 将已过冷却期的 cooldown 记录推进到 sellable
function refreshCooldownStatus(records: SkinRecord[]): {
  updated: SkinRecord[];
  changed: boolean;
} {
  let changed = false;
  const updated = records.map((record) => {
    if (
      record.status === 'cooldown' &&
      isCooldownOver(record.buyDate, record.cooldownDays)
    ) {
      changed = true;
      return { ...record, status: 'sellable' as const };
    }
    return record;
  });

  return { updated, changed };
}

export function useSkinRecords() {
  const [records, setRecords] = useState<SkinRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRecords = useCallback(async () => {
    try {
      const store = await getStore();
      const data = await store.get<unknown[]>(STORE_KEY);
      const migrated = migrateRecords(data ?? []);
      const { updated: refreshed, changed } = refreshCooldownStatus(migrated);
      setRecords(refreshed);

      // 如果发生了迁移或状态推进，立即写回持久化
      const shouldPersist = (migrated.length > 0 && data !== undefined) || changed;
      if (shouldPersist) {
        try {
          await store.set(STORE_KEY, refreshed);
          await store.save();
        } catch (err) {
          console.error('Failed to save records after migration/refresh:', err);
        }
      }
    } catch (err) {
      console.error('Failed to load records:', err);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const saveRecords = useCallback(async (newRecords: SkinRecord[]) => {
    try {
      const store = await getStore();
      await store.set(STORE_KEY, newRecords);
      await store.save();
    } catch (err) {
      console.error('Failed to save records:', err);
    }
  }, []);

  const addRecord = useCallback(
    async (record: SkinRecord) => {
      const updated = [...records, record];
      setRecords(updated);
      await saveRecords(updated);
    },
    [records, saveRecords],
  );

  const updateRecord = useCallback(
    async (id: string, updates: Partial<SkinRecord>) => {
      const updated = records.map((r) =>
        r.id === id ? { ...r, ...updates } : r,
      );
      setRecords(updated);
      await saveRecords(updated);
    },
    [records, saveRecords],
  );

  const deleteRecord = useCallback(
    async (id: string) => {
      const updated = records.filter((r) => r.id !== id);
      setRecords(updated);
      await saveRecords(updated);
    },
    [records, saveRecords],
  );

  return {
    records,
    loading,
    addRecord,
    updateRecord,
    deleteRecord,
    refresh: loadRecords,
  };
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function getCooldownEnd(buyDate: string, cooldownDays: number): Date {
  const date = new Date(buyDate);
  date.setDate(date.getDate() + cooldownDays);
  return date;
}

export function isCooldownOver(buyDate: string, cooldownDays: number): boolean {
  return Date.now() >= getCooldownEnd(buyDate, cooldownDays).getTime();
}

export function getDaysRemaining(buyDate: string, cooldownDays: number): number {
  const diff = getCooldownEnd(buyDate, cooldownDays).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}
