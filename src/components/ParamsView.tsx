import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { FeeSettings, SkinCategory } from '../types';
import type { SkinDictionary } from '../types';

const CATEGORIES: SkinCategory[] = [
  'Rifle', 'Pistol', 'SMG', 'Shotgun', 'Sniper', 'Knife', 'Gloves', 'Other',
];

interface ParamsViewProps {
  feeSettings: FeeSettings;
  defaultCooldownDays: number;
  dictionary: SkinDictionary;
  onUpdateFeeSettings: (fee: FeeSettings) => void;
  onUpdateDefaultCooldown: (days: number) => void;
  onAddSeries: (category: SkinCategory, series: string) => void;
  onAddSkinName: (category: SkinCategory, series: string, name: string) => void;
  onDeleteSeries: (category: SkinCategory, series: string) => void;
  onDeleteSkinName: (category: SkinCategory, series: string, name: string) => void;
  onRenameSeries: (category: SkinCategory, oldSeries: string, newSeries: string) => Promise<{ oldName: string; newName: string } | null>;
  onRenameSkinName: (category: SkinCategory, series: string, oldName: string, newName: string) => Promise<{ oldName: string; newName: string } | null>;
}

function ParamsView({
  feeSettings,
  defaultCooldownDays,
  dictionary,
  onUpdateFeeSettings,
  onUpdateDefaultCooldown,
  onAddSeries,
  onAddSkinName,
  onDeleteSeries,
  onDeleteSkinName,
  onRenameSeries,
  onRenameSkinName,
}: ParamsViewProps) {
  const { t } = useTranslation();
  const [marketFee, setMarketFee] = useState(
    String(feeSettings.marketFeeRate * 100),
  );
  const [platformFee, setPlatformFee] = useState(
    String(feeSettings.platformFeeRate * 100),
  );
  const [cooldown, setCooldown] = useState(String(defaultCooldownDays));

  // 字典编辑器状态
  const [selectedCategory, setSelectedCategory] = useState<SkinCategory>('Rifle');
  const [expandedSeries, setExpandedSeries] = useState<string | null>(null);
  const [newSeriesInput, setNewSeriesInput] = useState('');
  const [newSkinInput, setNewSkinInput] = useState('');
  const [renamingSeries, setRenamingSeries] = useState<string | null>(null);
  const [renameSeriesValue, setRenameSeriesValue] = useState('');
  const [renamingSkin, setRenamingSkin] = useState<{ series: string; name: string } | null>(null);
  const [renameSkinValue, setRenameSkinValue] = useState('');

  const handleSave = useCallback(() => {
    const mf = parseFloat(marketFee);
    const pf = parseFloat(platformFee);
    const cd = parseInt(cooldown, 10);

    if (isNaN(mf) || mf < 0 || mf > 100) return;
    if (isNaN(pf) || pf < 0 || pf > 100) return;
    if (isNaN(cd) || cd < 1) return;

    onUpdateFeeSettings({
      marketFeeRate: roundTo(mf / 100, 2),
      platformFeeRate: roundTo(pf / 100, 2),
    });
    onUpdateDefaultCooldown(cd);
  }, [marketFee, platformFee, cooldown, onUpdateFeeSettings, onUpdateDefaultCooldown]);

  const currentEntries = dictionary[selectedCategory] ?? [];

  const handleAddSeries = useCallback(() => {
    const trimmed = newSeriesInput.trim();
    if (trimmed) {
      onAddSeries(selectedCategory, trimmed);
      setNewSeriesInput('');
    }
  }, [newSeriesInput, selectedCategory, onAddSeries]);

  const handleAddSkin = useCallback(() => {
    const trimmed = newSkinInput.trim();
    if (trimmed && expandedSeries) {
      onAddSkinName(selectedCategory, expandedSeries, trimmed);
      setNewSkinInput('');
    }
  }, [newSkinInput, expandedSeries, selectedCategory, onAddSkinName]);

  const handleRenameSeries = useCallback(async () => {
    if (renamingSeries && renameSeriesValue.trim()) {
      const result = await onRenameSeries(selectedCategory, renamingSeries, renameSeriesValue.trim());
      if (result) {
        setRenamingSeries(null);
        setRenameSeriesValue('');
      }
    }
  }, [renamingSeries, renameSeriesValue, selectedCategory, onRenameSeries]);

  const handleRenameSkin = useCallback(async () => {
    if (renamingSkin && renameSkinValue.trim()) {
      const result = await onRenameSkinName(selectedCategory, renamingSkin.series, renamingSkin.name, renameSkinValue.trim());
      if (result) {
        setRenamingSkin(null);
        setRenameSkinValue('');
      }
    }
  }, [renamingSkin, renameSkinValue, selectedCategory, onRenameSkinName]);

  return (
    <div>
      <div className="section-eyebrow-olive">{t('params.title')}</div>

      {/* 字典编辑器 */}
      <div className="ribbon-card">
        <div className="ribbon-card-title">{t('params.dictTitle')}</div>
        <div className="ribbon-card-body-sage">
          <p className="input-hint" style={{ marginBottom: 12 }}>{t('params.dictDesc')}</p>

          <div className="input-group">
            <label>{t('calculator.category')}</label>
            <select
              className="text-input"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value as SkinCategory);
                setExpandedSeries(null);
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{t('category.' + c)}</option>
              ))}
            </select>
          </div>

          <div className="dict-add-row">
            <input
              type="text"
              className="text-input dict-input"
              placeholder={t('params.seriesName')}
              value={newSeriesInput}
              onChange={(e) => setNewSeriesInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddSeries(); }}
            />
            <button className="button-primary btn-sm" onClick={handleAddSeries}>
              {t('params.addSeries')}
            </button>
          </div>

          {currentEntries.length === 0 ? (
            <p className="input-hint">{t('params.noData')}</p>
          ) : (
            <div className="dict-tree">
              {currentEntries.map((entry) => (
                <div key={entry.series} className="dict-series-item">
                  <div className="dict-series-header">
                    {renamingSeries === entry.series ? (
                      <div className="dict-rename-row">
                        <input
                          type="text"
                          className="text-input rename-input"
                          value={renameSeriesValue}
                          onChange={(e) => setRenameSeriesValue(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSeries(); }}
                          autoFocus
                        />
                        <button className="button-primary btn-xs" onClick={handleRenameSeries}>{t('params.confirm')}</button>
                        <button className="button-secondary btn-xs" onClick={() => setRenamingSeries(null)}>{t('params.cancel')}</button>
                      </div>
                    ) : (
                      <>
                        <span
                          className="dict-series-name clickable"
                          onClick={() =>
                            setExpandedSeries(
                              expandedSeries === entry.series ? null : entry.series,
                            )
                          }
                        >
                          {expandedSeries === entry.series ? '▾ ' : '▸ '}
                          {entry.series}
                          <span className="dict-count"> ({entry.skinNames.length})</span>
                        </span>
                        <div className="dict-actions">
                          <button
                            className="button-secondary btn-xs"
                            onClick={() => {
                              setRenamingSeries(entry.series);
                              setRenameSeriesValue(entry.series);
                            }}
                          >
                            {t('params.rename')}
                          </button>
                          <button
                            className="button-secondary btn-xs btn-danger"
                            onClick={() => onDeleteSeries(selectedCategory, entry.series)}
                          >
                            {t('params.delete')}
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {expandedSeries === entry.series && (
                    <div className="dict-skin-list">
                      {entry.skinNames.map((skinName) => (
                        <div key={skinName} className="dict-skin-item">
                          {renamingSkin?.series === entry.series && renamingSkin?.name === skinName ? (
                            <div className="dict-rename-row">
                              <input
                                type="text"
                                className="text-input rename-input"
                                value={renameSkinValue}
                                onChange={(e) => setRenameSkinValue(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSkin(); }}
                                autoFocus
                              />
                              <button className="button-primary btn-xs" onClick={handleRenameSkin}>{t('params.confirm')}</button>
                              <button className="button-secondary btn-xs" onClick={() => setRenamingSkin(null)}>{t('params.cancel')}</button>
                            </div>
                          ) : (
                            <>
                              <span className="dict-skin-name">{skinName}</span>
                              <div className="dict-actions">
                                <button
                                  className="button-secondary btn-xs"
                                  onClick={() => {
                                    setRenamingSkin({ series: entry.series, name: skinName });
                                    setRenameSkinValue(skinName);
                                  }}
                                >
                                  {t('params.rename')}
                                </button>
                                <button
                                  className="button-secondary btn-xs btn-danger"
                                  onClick={() => onDeleteSkinName(selectedCategory, entry.series, skinName)}
                                >
                                  {t('params.delete')}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}

                      <div className="dict-add-row dict-add-skin-row">
                        <input
                          type="text"
                          className="text-input dict-input"
                          placeholder={t('params.skinName')}
                          value={newSkinInput}
                          onChange={(e) => setNewSkinInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleAddSkin(); }}
                        />
                        <button className="button-primary btn-sm" onClick={handleAddSkin}>
                          {t('params.addSkin')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 费率设置 */}
      <div style={{ marginTop: 8 }}>
        <div className="ribbon-card">
          <div className="ribbon-card-title">{t('params.cardTitle')}</div>
          <div className="ribbon-card-body-sage">

            <div className="input-group">
              <label htmlFor="marketFee">{t('params.marketFee')}</label>
              <input
                id="marketFee"
                type="number"
                min="0"
                max="100"
                step="0.1"
                className="text-input params-input"
                placeholder="10"
                value={marketFee}
                onChange={(e) => setMarketFee(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label htmlFor="platformFee">{t('params.platformFee')}</label>
              <input
                id="platformFee"
                type="number"
                min="0"
                max="100"
                step="0.1"
                className="text-input params-input"
                placeholder="5"
                value={platformFee}
                onChange={(e) => setPlatformFee(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label htmlFor="defaultCooldown">{t('params.defaultCooldown')}</label>
              <input
                id="defaultCooldown"
                type="number"
                min="1"
                step="1"
                className="text-input params-input"
                placeholder="7"
                value={cooldown}
                onChange={(e) => setCooldown(e.target.value)}
              />
            </div>

            <div className="params-summary">
              {t('params.summary')}: {(parseFloat(marketFee) + parseFloat(platformFee)).toFixed(1)}%
              &nbsp;|&nbsp; {t('params.coefficient')}: {(100 - parseFloat(marketFee) - parseFloat(platformFee)).toFixed(1)}%
            </div>

            <div className="button-bar">
              <button className="button-primary" onClick={handleSave}>
                {t('params.save')}
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export default ParamsView;
