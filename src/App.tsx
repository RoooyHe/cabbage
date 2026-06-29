import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import Sidebar from './components/Sidebar';
import CalculatorView from './components/CalculatorView';
import HistoryView from './components/HistoryView';
import ParamsView from './components/ParamsView';
import SettingsView from './components/SettingsView';
import { useSkinRecords } from './hooks/useSkinRecords';
import { useSkinDictionary } from './hooks/useSkinDictionary';
import { useAppSettings } from './hooks/useAppSettings';
import type { SkinRecord, ViewType } from './types';
import './App.css';

function App() {
  const [currentView, setCurrentView] = useState<ViewType>('calculator');
  const { t, i18n } = useTranslation();

  const {
    records,
    loading: recordsLoading,
    addRecord,
    updateRecord,
    deleteRecord,
  } = useSkinRecords();

  const {
    settings,
    loading: settingsLoading,
    updateFeeSettings,
    updateDefaultCooldown,
    updateLanguage,
    resetSettings,
  } = useAppSettings();

  const {
    dictionary,
    loading: dictLoading,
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
  } = useSkinDictionary();

  // Sync i18n language with stored settings
  useEffect(() => {
    if (settings.language && i18n.language !== settings.language) {
      i18n.changeLanguage(settings.language);
    }
  }, [settings.language, i18n]);

  // 自动归并：保存记录时将 category/series/name 归并到字典
  const handleAddRecord = useCallback(
    async (record: SkinRecord) => {
      await addRecord(record);
      await mergeEntry(record.category, record.series, record.name);
    },
    [addRecord, mergeEntry],
  );

  const loading = recordsLoading || settingsLoading || dictLoading;

  return (
    <div className="page-frame">
      <header className="top-banner">
        <div className="banner-left">
          <span className="banner-headline">{t('banner.headline')}</span>
          <span className="banner-sub">{t('banner.sub')}</span>
        </div>
        <div className="banner-right">
          <span className="phone-callout">1-800-CSGO-HELP</span>
        </div>
      </header>

      <div className="app-layout">
        <Sidebar currentView={currentView} onNavigate={setCurrentView} />

        <main className="main-content">
          {loading ? (
            <p className="input-hint">{t('common.loading')}</p>
          ) : (
            <>
              {currentView === 'calculator' && (
                <CalculatorView
                  onAdd={handleAddRecord}
                  defaultCooldownDays={settings.defaultCooldownDays}
                  getSeriesList={getSeriesList}
                  getSkinNameList={getSkinNameList}
                />
              )}
              {currentView === 'history' && (
                <HistoryView
                  records={records}
                  onUpdate={updateRecord}
                  onDelete={deleteRecord}
                  feeSettings={settings.feeSettings}
                  getSeriesList={getSeriesList}
                />
              )}
              {currentView === 'params' && (
                <ParamsView
                  feeSettings={settings.feeSettings}
                  defaultCooldownDays={settings.defaultCooldownDays}
                  dictionary={dictionary}
                  onUpdateFeeSettings={updateFeeSettings}
                  onUpdateDefaultCooldown={updateDefaultCooldown}
                  onAddSeries={addSeries}
                  onAddSkinName={addSkinName}
                  onDeleteSeries={deleteSeries}
                  onDeleteSkinName={deleteSkinName}
                  onRenameSeries={renameSeries}
                  onRenameSkinName={renameSkinName}
                />
              )}
              {currentView === 'settings' && (
                <SettingsView
                  recordCount={records.length}
                  language={settings.language}
                  onUpdateLanguage={updateLanguage}
                  onResetSettings={resetSettings}
                  onResetDictionary={resetDictionary}
                  records={records}
                />
              )}
            </>
          )}
        </main>
      </div>

      <footer className="footer-band">
        <div className="footer-nav">
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>{t('footer.find')}</a>
          <span className="footer-nav-sep">|</span>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>{t('footer.home')}</a>
          <span className="footer-nav-sep">|</span>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>{t('footer.onlineStore')}</a>
          <span className="footer-nav-sep">|</span>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>{t('footer.serviceSupport')}</a>
        </div>
        <div className="footer-legal">
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>{t('footer.copyright')}</a>
          &nbsp;2026 Cabbage Inc. All Rights Reserved.
        </div>
        <div className="footer-browser">
          {t('footer.browser')}
        </div>
      </footer>
    </div>
  );
}

export default App;
