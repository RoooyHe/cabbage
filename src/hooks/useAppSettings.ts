import { useCallback, useEffect, useState } from 'react';
import { Store } from '@tauri-apps/plugin-store';
import type { AppSettings, FeeSettings } from '../types';

const STORE_FILE = 'app_settings.json';
const STORE_KEY = 'settings';

const DEFAULT_SETTINGS: AppSettings = {
  feeSettings: {
    marketFeeRate: 0.10,
    platformFeeRate: 0.05,
  },
  defaultCooldownDays: 7,
  language: 'zh-CN',
};

let storeInstance: Store | null = null;

async function getStore(): Promise<Store> {
  if (!storeInstance) {
    storeInstance = await Store.load(STORE_FILE);
  }
  return storeInstance;
}

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    try {
      const store = await getStore();
      const data = await store.get<AppSettings>(STORE_KEY);
      setSettings(data ?? DEFAULT_SETTINGS);
    } catch (err) {
      console.error('Failed to load settings:', err);
      setSettings(DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveSettings = useCallback(async (newSettings: AppSettings) => {
    try {
      const store = await getStore();
      await store.set(STORE_KEY, newSettings);
      await store.save();
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  }, []);

  const updateFeeSettings = useCallback(
    async (fee: FeeSettings) => {
      const updated = { ...settings, feeSettings: fee };
      setSettings(updated);
      await saveSettings(updated);
    },
    [settings, saveSettings],
  );

  const updateDefaultCooldown = useCallback(
    async (days: number) => {
      const updated = { ...settings, defaultCooldownDays: days };
      setSettings(updated);
      await saveSettings(updated);
    },
    [settings, saveSettings],
  );

  const updateLanguage = useCallback(
    async (lang: string) => {
      const updated = { ...settings, language: lang };
      setSettings(updated);
      await saveSettings(updated);
    },
    [settings, saveSettings],
  );

  const resetSettings = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    await saveSettings(DEFAULT_SETTINGS);
  }, [saveSettings]);

  return {
    settings,
    loading,
    updateFeeSettings,
    updateDefaultCooldown,
    updateLanguage,
    resetSettings,
    refresh: loadSettings,
  };
}
