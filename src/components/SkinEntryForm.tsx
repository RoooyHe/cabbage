import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { SkinRecord, SkinCategory, WearLevel } from '../types';
import { generateId } from '../hooks/useSkinRecords';

interface SkinEntryFormProps {
  onAdd: (record: SkinRecord) => void;
  defaultCooldownDays?: number;
  getSeriesList?: (category: SkinCategory) => string[];
  getSkinNameList?: (category: SkinCategory, series: string) => string[];
}

const CATEGORIES: SkinCategory[] = [
  'Rifle', 'Pistol', 'SMG', 'Shotgun', 'Sniper', 'Knife', 'Gloves', 'Other',
];

const WEAR_LEVELS: WearLevel[] = ['FN', 'MW', 'FT', 'WW', 'BS'];

interface FormState {
  category: SkinCategory;
  series: string;
  name: string;
  wear: WearLevel;
  wearValue: string;
  buyPrice: string;
  steamPrice: string;
  cooldownDays: string;
}

function makeDefaultForm(defaultCooldownDays: number): FormState {
  return {
    category: 'Rifle',
    series: '',
    name: '',
    wear: 'FT',
    wearValue: '',
    buyPrice: '',
    steamPrice: '',
    cooldownDays: String(defaultCooldownDays),
  };
}

function SkinEntryForm({
  onAdd,
  defaultCooldownDays = 7,
  getSeriesList,
  getSkinNameList,
}: SkinEntryFormProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<FormState>(makeDefaultForm(defaultCooldownDays));

  // 自动补全状态
  const [showSeriesSuggestions, setShowSeriesSuggestions] = useState(false);
  const [showSkinSuggestions, setShowSkinSuggestions] = useState(false);
  const [seriesFocusIndex, setSeriesFocusIndex] = useState(-1);
  const [skinFocusIndex, setSkinFocusIndex] = useState(-1);
  const seriesRef = useRef<HTMLInputElement>(null);
  const skinRef = useRef<HTMLInputElement>(null);

  const seriesSuggestions = getSeriesList
    ? getSeriesList(form.category).filter(
        (s) => s.toLowerCase().includes(form.series.toLowerCase()),
      )
    : [];

  const skinSuggestions = getSkinNameList && form.series
    ? getSkinNameList(form.category, form.series).filter(
        (n) => n.toLowerCase().includes(form.name.toLowerCase()),
      )
    : [];

  // 点击外部关闭下拉
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.autocomplete-wrapper')) {
        setShowSeriesSuggestions(false);
        setShowSkinSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const set = useCallback(
    (field: keyof FormState) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
      },
    [],
  );

  const handleSubmit = useCallback(() => {
    const buyPrice = parseFloat(form.buyPrice);
    const steamPrice = parseFloat(form.steamPrice);
    const cooldownDays = parseInt(form.cooldownDays, 10);
    const wearValue = form.wearValue.trim() === ''
      ? null
      : parseFloat(form.wearValue);

    if (
      !form.name.trim() ||
      isNaN(buyPrice) || buyPrice <= 0 ||
      isNaN(steamPrice) || steamPrice <= 0 ||
      isNaN(cooldownDays) || cooldownDays <= 0
    ) {
      return;
    }

    if (wearValue !== null && (wearValue < 0 || wearValue > 1)) {
      return;
    }

    const now = new Date().toISOString();
    const record: SkinRecord = {
      id: generateId(),
      recordType: 'calculation',
      status: 'calculated',
      category: form.category,
      series: form.series.trim(),
      name: form.name.trim(),
      wear: form.wear,
      wearValue,
      buyPrice,
      steamPrice,
      actualSellPrice: null,
      cooldownDays,
      buyDate: now,
    };

    onAdd(record);
    // 保留饰品元信息，方便连续比价；清空价格输入
    setForm((prev) => ({
      ...makeDefaultForm(defaultCooldownDays),
      category: prev.category,
      series: prev.series,
      name: prev.name,
      wear: prev.wear,
      wearValue: prev.wearValue,
      cooldownDays: prev.cooldownDays,
    }));
  }, [form, onAdd, defaultCooldownDays]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  // 系列自动补全键盘导航
  const handleSeriesKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!showSeriesSuggestions || seriesSuggestions.length === 0) {
        if (e.key === 'Enter') handleSubmit();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSeriesFocusIndex((prev) => Math.min(prev + 1, seriesSuggestions.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSeriesFocusIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && seriesFocusIndex >= 0) {
        e.preventDefault();
        setForm((prev) => ({ ...prev, series: seriesSuggestions[seriesFocusIndex] }));
        setShowSeriesSuggestions(false);
        setSeriesFocusIndex(-1);
      } else if (e.key === 'Escape') {
        setShowSeriesSuggestions(false);
        setSeriesFocusIndex(-1);
      }
    },
    [showSeriesSuggestions, seriesSuggestions, seriesFocusIndex, handleSubmit],
  );

  // 皮肤名称自动补全键盘导航
  const handleSkinKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!showSkinSuggestions || skinSuggestions.length === 0) {
        if (e.key === 'Enter') handleSubmit();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSkinFocusIndex((prev) => Math.min(prev + 1, skinSuggestions.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSkinFocusIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && skinFocusIndex >= 0) {
        e.preventDefault();
        setForm((prev) => ({ ...prev, name: skinSuggestions[skinFocusIndex] }));
        setShowSkinSuggestions(false);
        setSkinFocusIndex(-1);
      } else if (e.key === 'Escape') {
        setShowSkinSuggestions(false);
        setSkinFocusIndex(-1);
      }
    },
    [showSkinSuggestions, skinSuggestions, skinFocusIndex, handleSubmit],
  );

  return (
    <div>
      <div className="section-eyebrow-olive">{t('calculator.title')}</div>
      <div className="ribbon-card">
        <div className="ribbon-card-title">{t('calculator.cardTitle')}</div>
        <div className="ribbon-card-body-sage">

          <div className="input-group">
            <label htmlFor="category">{t('calculator.category')}</label>
            <select
              id="category"
              className="text-input"
              value={form.category}
              onChange={(e) => {
                setForm((prev) => ({
                  ...prev,
                  category: e.target.value as SkinCategory,
                  series: '',
                  name: '',
                }));
                setShowSeriesSuggestions(false);
                setShowSkinSuggestions(false);
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{t('category.' + c)}</option>
              ))}
            </select>
          </div>

          <div className="input-group autocomplete-wrapper">
            <label htmlFor="series">{t('calculator.series')}</label>
            <input
              id="series"
              ref={seriesRef}
              type="text"
              className="text-input"
              placeholder={t('calculator.placeholder.series')}
              value={form.series}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, series: e.target.value }));
                setShowSeriesSuggestions(true);
                setSeriesFocusIndex(-1);
              }}
              onFocus={() => setShowSeriesSuggestions(true)}
              onKeyDown={handleSeriesKeyDown}
            />
            {showSeriesSuggestions && seriesSuggestions.length > 0 && (
              <ul className="autocomplete-dropdown">
                {seriesSuggestions.map((s, i) => (
                  <li
                    key={s}
                    className={`autocomplete-item ${i === seriesFocusIndex ? 'autocomplete-item-active' : ''}`}
                    onMouseDown={() => {
                      setForm((prev) => ({ ...prev, series: s }));
                      setShowSeriesSuggestions(false);
                      skinRef.current?.focus();
                    }}
                  >
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="input-group autocomplete-wrapper">
            <label htmlFor="skinName">{t('calculator.skinName')}</label>
            <input
              id="skinName"
              ref={skinRef}
              type="text"
              className="text-input"
              placeholder={t('calculator.placeholder.skinName')}
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                setShowSkinSuggestions(true);
                setSkinFocusIndex(-1);
              }}
              onFocus={() => setShowSkinSuggestions(true)}
              onKeyDown={handleSkinKeyDown}
            />
            {showSkinSuggestions && skinSuggestions.length > 0 && (
              <ul className="autocomplete-dropdown">
                {skinSuggestions.map((n, i) => (
                  <li
                    key={n}
                    className={`autocomplete-item ${i === skinFocusIndex ? 'autocomplete-item-active' : ''}`}
                    onMouseDown={() => {
                      setForm((prev) => ({ ...prev, name: n }));
                      setShowSkinSuggestions(false);
                    }}
                  >
                    {n}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-row">
            <div className="input-group form-col">
              <label htmlFor="wear">{t('calculator.wear')}</label>
              <select
                id="wear"
                className="text-input"
                value={form.wear}
                onChange={set('wear')}
              >
                {WEAR_LEVELS.map((w) => (
                  <option key={w} value={w}>{w} &mdash; {t('wear.' + w)}</option>
                ))}
              </select>
            </div>
            <div className="input-group form-col">
              <label htmlFor="wearValue">{t('calculator.wearValue')}</label>
              <input
                id="wearValue"
                type="number"
                min="0"
                max="1"
                step="0.0001"
                className="text-input"
                placeholder={t('calculator.placeholder.wearValue')}
                value={form.wearValue}
                onChange={set('wearValue')}
                onKeyDown={handleKeyDown}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="input-group form-col">
              <label htmlFor="buyPrice">{t('calculator.buyPrice')}</label>
              <input
                id="buyPrice"
                type="number"
                min="0"
                step="0.01"
                className="text-input"
                placeholder={t('calculator.placeholder.buyPrice')}
                value={form.buyPrice}
                onChange={set('buyPrice')}
                onKeyDown={handleKeyDown}
              />
            </div>
            <div className="input-group form-col">
              <label htmlFor="steamPrice">{t('calculator.steamPrice')}</label>
              <input
                id="steamPrice"
                type="number"
                min="0"
                step="0.01"
                className="text-input"
                placeholder={t('calculator.placeholder.steamPrice')}
                value={form.steamPrice}
                onChange={set('steamPrice')}
                onKeyDown={handleKeyDown}
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="cooldownDays">{t('calculator.cooldownDays')}</label>
            <input
              id="cooldownDays"
              type="number"
              min="1"
              step="1"
              className="text-input cooldown-input"
              placeholder={String(defaultCooldownDays)}
              value={form.cooldownDays}
              onChange={set('cooldownDays')}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className="button-bar">
            <button className="button-primary" onClick={handleSubmit}>
              {t('calculator.calculate')}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

export default SkinEntryForm;
