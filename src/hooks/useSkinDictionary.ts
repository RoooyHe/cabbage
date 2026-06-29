import { useCallback, useEffect, useState } from 'react';
import { Store } from '@tauri-apps/plugin-store';
import type { SkinDictionary, SkinCategory } from '../types';

const STORE_FILE = 'skin_dictionary.json';
const STORE_KEY = 'dictionary';

let storeInstance: Store | null = null;

async function getStore(): Promise<Store> {
  if (!storeInstance) {
    storeInstance = await Store.load(STORE_FILE);
  }
  return storeInstance;
}

const EMPTY_DICT: SkinDictionary = {};

export function useSkinDictionary() {
  const [dictionary, setDictionary] = useState<SkinDictionary>(EMPTY_DICT);
  const [loading, setLoading] = useState(true);

  const loadDictionary = useCallback(async () => {
    try {
      const store = await getStore();
      const data = await store.get<SkinDictionary>(STORE_KEY);
      setDictionary(data ?? EMPTY_DICT);
    } catch (err) {
      console.error('Failed to load skin dictionary:', err);
      setDictionary(EMPTY_DICT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDictionary();
  }, [loadDictionary]);

  const saveDictionary = useCallback(async (newDict: SkinDictionary) => {
    try {
      const store = await getStore();
      await store.set(STORE_KEY, newDict);
      await store.save();
    } catch (err) {
      console.error('Failed to save skin dictionary:', err);
    }
  }, []);

  // 归并一条记录的 category/series/name 到字典
  const mergeEntry = useCallback(
    async (category: SkinCategory, series: string, name: string) => {
      const seriesTrimmed = series.trim();
      const nameTrimmed = name.trim();
      if (!seriesTrimmed || !nameTrimmed) return;

      const updated = { ...dictionary };
      if (!updated[category]) {
        updated[category] = [];
      }

      const catEntries = updated[category];
      const existingSeries = catEntries.find(
        (s) => s.series === seriesTrimmed,
      );

      if (existingSeries) {
        if (!existingSeries.skinNames.includes(nameTrimmed)) {
          existingSeries.skinNames = [...existingSeries.skinNames, nameTrimmed];
        }
      } else {
        catEntries.push({ series: seriesTrimmed, skinNames: [nameTrimmed] });
      }

      setDictionary(updated);
      await saveDictionary(updated);
    },
    [dictionary, saveDictionary],
  );

  // 手动添加一个系列
  const addSeries = useCallback(
    async (category: SkinCategory, series: string) => {
      const seriesTrimmed = series.trim();
      if (!seriesTrimmed) return;

      const updated = { ...dictionary };
      if (!updated[category]) {
        updated[category] = [];
      }

      if (!updated[category].find((s) => s.series === seriesTrimmed)) {
        updated[category] = [
          ...updated[category],
          { series: seriesTrimmed, skinNames: [] },
        ];
      }

      setDictionary(updated);
      await saveDictionary(updated);
    },
    [dictionary, saveDictionary],
  );

  // 手动添加一个皮肤名称
  const addSkinName = useCallback(
    async (category: SkinCategory, series: string, name: string) => {
      const nameTrimmed = name.trim();
      if (!nameTrimmed) return;

      const updated = { ...dictionary };
      const catEntries = updated[category] ?? [];
      const entry = catEntries.find((s) => s.series === series);

      if (entry && !entry.skinNames.includes(nameTrimmed)) {
        entry.skinNames = [...entry.skinNames, nameTrimmed];
      }

      setDictionary(updated);
      await saveDictionary(updated);
    },
    [dictionary, saveDictionary],
  );

  // 删除一个系列（不影响历史记录原始值）
  const deleteSeries = useCallback(
    async (category: SkinCategory, series: string) => {
      const updated = { ...dictionary };
      if (updated[category]) {
        updated[category] = updated[category].filter(
          (s) => s.series !== series,
        );
        if (updated[category].length === 0) {
          delete updated[category];
        }
      }
      setDictionary(updated);
      await saveDictionary(updated);
    },
    [dictionary, saveDictionary],
  );

  // 删除一个皮肤名称（不影响历史记录原始值）
  const deleteSkinName = useCallback(
    async (category: SkinCategory, series: string, name: string) => {
      const updated = { ...dictionary };
      const catEntries = updated[category];
      if (catEntries) {
        const entry = catEntries.find((s) => s.series === series);
        if (entry) {
          entry.skinNames = entry.skinNames.filter((n) => n !== name);
        }
      }
      setDictionary(updated);
      await saveDictionary(updated);
    },
    [dictionary, saveDictionary],
  );

  // 重命名系列（同步更新历史记录中的旧值）
  const renameSeries = useCallback(
    async (
      category: SkinCategory,
      oldSeries: string,
      newSeries: string,
    ): Promise<{ oldName: string; newName: string } | null> => {
      const trimmed = newSeries.trim();
      if (!trimmed || trimmed === oldSeries) return null;

      const updated = { ...dictionary };
      const catEntries = updated[category];
      if (!catEntries) return null;

      const entry = catEntries.find((s) => s.series === oldSeries);
      if (!entry) return null;

      entry.series = trimmed;
      setDictionary(updated);
      await saveDictionary(updated);

      return { oldName: oldSeries, newName: trimmed };
    },
    [dictionary, saveDictionary],
  );

  // 重命名皮肤名称（同步更新历史记录中的旧值）
  const renameSkinName = useCallback(
    async (
      category: SkinCategory,
      series: string,
      oldName: string,
      newName: string,
    ): Promise<{ oldName: string; newName: string } | null> => {
      const trimmed = newName.trim();
      if (!trimmed || trimmed === oldName) return null;

      const updated = { ...dictionary };
      const catEntries = updated[category];
      if (!catEntries) return null;

      const entry = catEntries.find((s) => s.series === series);
      if (!entry) return null;

      const idx = entry.skinNames.indexOf(oldName);
      if (idx === -1) return null;

      entry.skinNames[idx] = trimmed;
      setDictionary(updated);
      await saveDictionary(updated);

      return { oldName, newName: trimmed };
    },
    [dictionary, saveDictionary],
  );

  // 获取某个类别下的系列列表
  const getSeriesList = useCallback(
    (category: SkinCategory): string[] => {
      return (dictionary[category] ?? []).map((s) => s.series);
    },
    [dictionary],
  );

  // 获取某个类别+系列下的皮肤名称列表
  const getSkinNameList = useCallback(
    (category: SkinCategory, series: string): string[] => {
      const entry = (dictionary[category] ?? []).find(
        (s) => s.series === series,
      );
      return entry?.skinNames ?? [];
    },
    [dictionary],
  );

  // 重置字典
  const resetDictionary = useCallback(async () => {
    setDictionary(EMPTY_DICT);
    await saveDictionary(EMPTY_DICT);
  }, [saveDictionary]);

  return {
    dictionary,
    loading,
    mergeEntry,
    addSeries,
    addSkinName,
    deleteSeries,
    deleteSkinName,
    renameSeries,
    renameSkinName,
    getSeriesList,
    getSkinNameList,
    resetDictionary,
    refresh: loadDictionary,
  };
}
