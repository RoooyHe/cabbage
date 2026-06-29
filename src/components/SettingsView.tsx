import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SkinRecord } from '../types';

interface SettingsViewProps {
  recordCount: number;
  language: string;
  onUpdateLanguage: (lang: string) => void;
  onResetSettings: () => void;
  onResetDictionary: () => void;
  records: SkinRecord[];
}

function SettingsView({
  recordCount,
  language,
  onUpdateLanguage,
  onResetSettings,
  onResetDictionary,
  records,
}: SettingsViewProps) {
  const { t, i18n } = useTranslation();
  const [showResetDictConfirm, setShowResetDictConfirm] = useState(false);
  const [showResetAllConfirm, setShowResetAllConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang);
    onUpdateLanguage(lang);
  };

  // 导出全部记录到 CSV
  const exportCsv = () => {
    setExporting(true);
    try {
      const header = [
        'ID,类别,系列,皮肤名称,磨损级别,磨损值,类型,状态,BUFF买入价,Steam参考价,实际卖出价,冷却天数,购入日期',
      ];
      const rows = records.map((r) =>
        [
          r.id,
          r.category,
          `"${r.series}"`,
          `"${r.name}"`,
          r.wear,
          r.wearValue ?? '',
          r.recordType,
          r.status,
          r.buyPrice,
          r.steamPrice,
          r.actualSellPrice ?? '',
          r.cooldownDays,
          r.buyDate,
        ].join(','),
      );
      const csv = '\uFEFF' + header + '\n' + rows.join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cabbage_records_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  // 导出全部记录到 JSON
  const exportJson = () => {
    setExporting(true);
    try {
      const json = JSON.stringify(records, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cabbage_records_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="section-eyebrow-olive">{t('settings.title')}</div>

      {/* 应用信息 */}
      <div className="ribbon-card">
        <div className="ribbon-card-title">{t('settings.cardTitle')}</div>
        <div className="ribbon-card-body-sage">

          <div className="settings-info">
            <div className="settings-row">
              <span className="settings-label">{t('settings.recordCount')}</span>
              <span className="settings-value">{recordCount}</span>
            </div>
            <div className="settings-row">
              <span className="settings-label">{t('settings.version')}</span>
              <span className="settings-value">0.1.0</span>
            </div>
            <div className="settings-row">
              <span className="settings-label">{t('settings.storage')}</span>
              <span className="settings-value">@tauri-apps/plugin-store</span>
            </div>
            <div className="settings-row">
              <span className="settings-label">{t('settings.language')}</span>
              <span className="settings-value">
                <select
                  className="text-input lang-select"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                >
                  <option value="zh-CN">中文</option>
                  <option value="en-US">English</option>
                </select>
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* 数据管理 */}
      <div style={{ marginTop: 8 }}>
        <div className="ribbon-card">
          <div className="ribbon-card-title">{t('settings.dataManagement')}</div>
          <div className="ribbon-card-body-sage">

            <div className="settings-actions">
              <div className="settings-row">
                <span className="settings-label">{t('settings.exportAllRecords')}</span>
                <div className="settings-value">
                  <button
                    className="button-primary btn-sm"
                    onClick={exportCsv}
                    disabled={exporting || records.length === 0}
                    style={{ marginRight: 8 }}
                  >
                    {t('settings.exportCsv')}
                  </button>
                  <button
                    className="button-primary btn-sm"
                    onClick={exportJson}
                    disabled={exporting || records.length === 0}
                  >
                    {t('settings.exportJson')}
                  </button>
                </div>
              </div>

              <div className="settings-row">
                <span className="settings-label">{t('settings.resetDictionary')}</span>
                <span className="settings-value">
                  {showResetDictConfirm ? (
                    <span className="confirm-group">
                      <span style={{ marginRight: 8, color: '#e91d2a' }}>
                        {t('settings.resetDictConfirm')}
                      </span>
                      <button
                        className="button-primary btn-sm"
                        onClick={() => {
                          onResetDictionary();
                          setShowResetDictConfirm(false);
                        }}
                        style={{ marginRight: 4 }}
                      >
                        {t('params.confirm')}
                      </button>
                      <button
                        className="button-secondary btn-sm"
                        onClick={() => setShowResetDictConfirm(false)}
                      >
                        {t('params.cancel')}
                      </button>
                    </span>
                  ) : (
                    <button
                      className="button-secondary btn-sm"
                      onClick={() => setShowResetDictConfirm(true)}
                    >
                      {t('settings.resetDictionary')}
                    </button>
                  )}
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* 重置所有设置 */}
      <div style={{ marginTop: 8 }}>
        <div className="ribbon-card">
          <div className="ribbon-card-title">{t('settings.cardTitle')}</div>
          <div className="ribbon-card-body-peach">
            {showResetAllConfirm ? (
              <div className="confirm-group">
                <span style={{ marginRight: 8, color: '#e91d2a' }}>
                  {t('settings.resetAllConfirm')}
                </span>
                <button
                  className="button-primary btn-sm"
                  onClick={() => {
                    onResetSettings();
                    setShowResetAllConfirm(false);
                  }}
                  style={{ marginRight: 4 }}
                >
                  {t('params.confirm')}
                </button>
                <button
                  className="button-secondary btn-sm"
                  onClick={() => setShowResetAllConfirm(false)}
                >
                  {t('params.cancel')}
                </button>
              </div>
            ) : (
              <div className="button-bar">
                <button
                  className="button-primary"
                  onClick={() => setShowResetAllConfirm(true)}
                >
                  {t('settings.reset')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsView;
