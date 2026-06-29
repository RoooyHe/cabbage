import { useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  FeeSettings,
  SkinRecord,
  SkinCategory,
  RecordStatus,
  SortField,
  SortDirection,
} from '../types';
import { calculate } from '../utils/calculate';
import {
  getCooldownEnd,
  isCooldownOver,
  getDaysRemaining,
} from '../hooks/useSkinRecords';

const CATEGORIES: SkinCategory[] = [
  'Rifle', 'Pistol', 'SMG', 'Shotgun', 'Sniper', 'Knife', 'Gloves', 'Other',
];

const STATUS_OPTIONS: (RecordStatus | '')[] = [
  '',
  'calculated',
  'cooldown',
  'sellable',
  'sold',
];

interface SkinRecordListProps {
  records: SkinRecord[];
  onUpdate: (id: string, updates: Partial<SkinRecord>) => void;
  onDelete: (id: string) => void;
  feeSettings: FeeSettings;
  getSeriesList?: (category: SkinCategory) => string[];
}

function formatCNY(value: number): string {
  return value.toFixed(2);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function SkinRecordList({
  records,
  onUpdate,
  onDelete,
  feeSettings,
  getSeriesList,
}: SkinRecordListProps) {
  const { t } = useTranslation();

  // ─── 筛选状态 ───
  const [filterCategory, setFilterCategory] = useState<SkinCategory | ''>('');
  const [filterSeries, setFilterSeries] = useState('');
  const [filterStatus, setFilterStatus] = useState<RecordStatus | ''>('');
  const [discountMin, setDiscountMin] = useState('');
  const [discountMax, setDiscountMax] = useState('');
  const [sortField, setSortField] = useState<SortField>('buyDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // ─── 编辑实际售价状态 ───
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actualPrice, setActualPrice] = useState('');

  // ─── 导出状态 ───
  const [exporting, setExporting] = useState(false);

  const startEdit = useCallback((id: string) => {
    setEditingId(id);
    setActualPrice('');
  }, []);

  const confirmActualPrice = useCallback(
    (record: SkinRecord) => {
      const price = parseFloat(actualPrice);
      if (isNaN(price) || price <= 0) return;
      onUpdate(record.id, {
        actualSellPrice: price,
        status: 'sold',
      });
      setEditingId(null);
      setActualPrice('');
    },
    [actualPrice, onUpdate],
  );

  const handlePurchase = useCallback(
    (record: SkinRecord) => {
      onUpdate(record.id, {
        recordType: 'purchase',
        status: 'cooldown',
        buyDate: new Date().toISOString(),
      });
    },
    [onUpdate],
  );

  // ─── 筛选与排序 ───
  const seriesOptions = useMemo(() => {
    if (!getSeriesList || !filterCategory) return [];
    return getSeriesList(filterCategory as SkinCategory);
  }, [getSeriesList, filterCategory]);

  const filteredAndSortedRecords = useMemo(() => {
    let result = [...records];

    // 筛选
    if (filterCategory) {
      result = result.filter((r) => r.category === filterCategory);
    }
    if (filterSeries) {
      result = result.filter((r) => r.series === filterSeries);
    }
    if (filterStatus) {
      result = result.filter((r) => r.status === filterStatus);
    }
    if (discountMin !== '') {
      const min = parseFloat(discountMin);
      if (!isNaN(min)) {
        result = result.filter((r) => {
          const cr = calculate({ buffPrice: r.buyPrice, steamPrice: r.steamPrice }, feeSettings);
          return cr.discountRate !== null && cr.discountRate >= min;
        });
      }
    }
    if (discountMax !== '') {
      const max = parseFloat(discountMax);
      if (!isNaN(max)) {
        result = result.filter((r) => {
          const cr = calculate({ buffPrice: r.buyPrice, steamPrice: r.steamPrice }, feeSettings);
          return cr.discountRate !== null && cr.discountRate <= max;
        });
      }
    }

    // 排序
    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'buyDate') {
        cmp = new Date(a.buyDate).getTime() - new Date(b.buyDate).getTime();
      } else if (sortField === 'discountRate') {
        const ca = calculate({ buffPrice: a.buyPrice, steamPrice: a.steamPrice }, feeSettings);
        const cb = calculate({ buffPrice: b.buyPrice, steamPrice: b.steamPrice }, feeSettings);
        cmp = (ca.discountRate ?? 999) - (cb.discountRate ?? 999);
      } else if (sortField === 'profit') {
        const ca = calculate({ buffPrice: a.buyPrice, steamPrice: a.steamPrice }, feeSettings);
        const cb = calculate({ buffPrice: b.buyPrice, steamPrice: b.steamPrice }, feeSettings);
        cmp = ca.profit - cb.profit;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [
    records,
    filterCategory,
    filterSeries,
    filterStatus,
    discountMin,
    discountMax,
    sortField,
    sortDirection,
    feeSettings,
  ]);

  // ─── 聚合统计 ───
  const summary = useMemo(() => {
    const purchased = records.filter((r) => r.recordType === 'purchase');
    const sold = records.filter((r) => r.status === 'sold');
    const totalPurchased = purchased.length;
    const totalSold = sold.length;

    let totalProfit = 0;
    let discountSum = 0;
    let discountCount = 0;

    sold.forEach((r) => {
      if (r.actualSellPrice !== null) {
        const result = calculate(
          { buffPrice: r.buyPrice, steamPrice: r.actualSellPrice },
          feeSettings,
        );
        totalProfit += result.profit;
      }
    });

    records.forEach((r) => {
      const cr = calculate({ buffPrice: r.buyPrice, steamPrice: r.steamPrice }, feeSettings);
      if (cr.discountRate !== null) {
        discountSum += cr.discountRate;
        discountCount++;
      }
    });

    return {
      totalPurchased,
      totalSold,
      totalProfit: roundTo(totalProfit, 2),
      avgDiscount: discountCount > 0 ? roundTo(discountSum / discountCount, 2) : null,
      soldCount: sold.length,
    };
  }, [records, feeSettings]);

  // ─── 导出 CSV ───
  const exportCsv = useCallback(() => {
    setExporting(true);
    try {
      const header = [
        'ID', '类别', '系列', '皮肤名称', '磨损级别', '磨损值',
        '类型', '状态', 'BUFF买入价', 'Steam参考价', '实际卖出价',
        '冷却天数', '购入日期',
      ].join(',');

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
  }, [records]);

  // ─── 导出 JSON ───
  const exportJson = useCallback(() => {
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
  }, [records]);

  return (
    <div>
      {/* ─── 聚合统计 ─── */}
      <div className="summary-cards">
        <div className="summary-card">
          <span className="summary-label">{t('filter.summary.totalPurchased')}</span>
          <span className="summary-value">{summary.totalPurchased}</span>
        </div>
        <div className="summary-card">
          <span className="summary-label">{t('filter.summary.totalSold')}</span>
          <span className="summary-value">{summary.totalSold}</span>
        </div>
        <div className="summary-card">
          <span className="summary-label">{t('filter.summary.totalProfit')}</span>
          <span className={'summary-value ' + (summary.totalProfit >= 0 ? 'profit' : 'loss')}>
            {summary.totalProfit >= 0 ? '+' : ''}{formatCNY(summary.totalProfit)}
          </span>
        </div>
        <div className="summary-card">
          <span className="summary-label">{t('filter.summary.avgDiscount')}</span>
          <span className="summary-value">
            {summary.avgDiscount !== null ? `${summary.avgDiscount.toFixed(2)}%` : '—'}
          </span>
        </div>
      </div>

      {/* ─── 筛选器 ─── */}
      <div className="filter-bar">
        <div className="filter-row">
          <div className="filter-group">
            <label className="filter-label">{t('filter.title')}</label>
          </div>
          <div className="filter-group">
            <select
              className="text-input filter-select"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value as SkinCategory | '');
                setFilterSeries('');
              }}
            >
              <option value="">{t('filter.allCategories')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{t('category.' + c)}</option>
              ))}
            </select>
          </div>
          {filterCategory && (
            <div className="filter-group">
              <select
                className="text-input filter-select"
                value={filterSeries}
                onChange={(e) => setFilterSeries(e.target.value)}
              >
                <option value="">{t('filter.series')}</option>
                {seriesOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}
          <div className="filter-group">
            <select
              className="text-input filter-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as RecordStatus | '')}
            >
              <option value="">{t('filter.allStatus')}</option>
              {STATUS_OPTIONS.filter(Boolean).map((s) => (
                <option key={s} value={s}>{t('history.status.' + s)}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <input
              type="number"
              className="text-input filter-input"
              placeholder={t('filter.discountMin')}
              value={discountMin}
              onChange={(e) => setDiscountMin(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <input
              type="number"
              className="text-input filter-input"
              placeholder={t('filter.discountMax')}
              value={discountMax}
              onChange={(e) => setDiscountMax(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              className="text-input filter-select"
              value={sortField}
              onChange={(e) => setSortField(e.target.value as SortField)}
            >
              <option value="buyDate">{t('filter.sortDate')}</option>
              <option value="discountRate">{t('filter.sortDiscount')}</option>
              <option value="profit">{t('filter.sortProfit')}</option>
            </select>
          </div>
          <div className="filter-group">
            <button
              className="button-secondary btn-sm"
              onClick={() =>
                setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
              }
            >
              {sortDirection === 'asc' ? '↑' : '↓'} {t('filter.' + sortDirection)}
            </button>
          </div>
          <div className="filter-group">
            <button
              className="button-secondary btn-sm"
              onClick={() => {
                setFilterCategory('');
                setFilterSeries('');
                setFilterStatus('');
                setDiscountMin('');
                setDiscountMax('');
                setSortField('buyDate');
                setSortDirection('desc');
              }}
            >
              {t('filter.reset')}
            </button>
          </div>
        </div>
        <div className="filter-row filter-row-export">
          <button
            className="button-primary btn-sm"
            onClick={exportCsv}
            disabled={exporting || records.length === 0}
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

      {/* ─── 记录列表 ─── */}
      {filteredAndSortedRecords.length === 0 ? (
        <p className="input-hint">{t('history.empty')}</p>
      ) : (
        <div className="record-list">
          {filteredAndSortedRecords.map((record, idx) => {
            const expectedResult = calculate(
              {
                buffPrice: record.buyPrice,
                steamPrice: record.steamPrice,
                cooldownDays: record.cooldownDays,
              },
              feeSettings,
            );

            const isCalculation = record.recordType === 'calculation';
            const cooldownEnd = getCooldownEnd(
              record.buyDate,
              record.cooldownDays,
            );
            const cooldownOver = isCooldownOver(
              record.buyDate,
              record.cooldownDays,
            );
            const daysRemaining = getDaysRemaining(
              record.buyDate,
              record.cooldownDays,
            );

            let actualResult: ReturnType<typeof calculate> | null = null;
            let comparisonText = '';
            let comparisonClass = '';

            if (record.status === 'sold' && record.actualSellPrice !== null) {
              actualResult = calculate(
                {
                  buffPrice: record.buyPrice,
                  steamPrice: record.actualSellPrice,
                  cooldownDays: record.cooldownDays,
                },
                feeSettings,
              );
              const diff = actualResult.profit - expectedResult.profit;
              comparisonText = diff >= 0 ? `+${formatCNY(diff)}` : formatCNY(diff);
              comparisonClass = diff >= 0 ? 'profit' : 'loss';
            }

            const canFillActual =
              record.status === 'sellable' ||
              (record.status !== 'sold' && !isCalculation && cooldownOver);

            let statusText: string;
            let statusClass: string;
            if (record.status === 'sold') {
              statusText = t('history.status.sold');
              statusClass = 'status-sold';
            } else if (isCalculation) {
              statusText = t('history.status.calculated');
              statusClass = 'status-calculated';
            } else if (canFillActual) {
              statusText = t('history.status.ready');
              statusClass = 'status-ready';
            } else {
              statusText = `${t('history.status.cooling')} (${daysRemaining}${t('common.d')})`;
              statusClass = 'status-cooling';
            }

            return (
              <div key={record.id} className="record-card">
                <div className="record-header">
                  <span className="record-number">#{idx + 1}</span>
                  <span className="record-skin">
                    {record.series ? `${record.series} | ` : ''}
                    {record.name}
                    <span className="record-wear">
                      {' '}[{t('wear.' + record.wear)}
                      {record.wearValue !== null
                        ? ` ${record.wearValue.toFixed(4)}`
                        : ''}
                      ]
                    </span>
                  </span>
                  <span className={`record-status ${statusClass}`}>
                    {statusText}
                  </span>
                </div>

                <div className="record-body">
                  <div className="record-grid">
                    <div className="record-field">
                      <span className="record-label">
                        {t('history.header.category')}
                      </span>
                      <span className="record-value">
                        {t('category.' + record.category)}
                      </span>
                    </div>
                    <div className="record-field">
                      <span className="record-label">
                        {t('history.header.buyPrice')}
                      </span>
                      <span className="record-value">
                        {formatCNY(record.buyPrice)}
                      </span>
                    </div>
                    <div className="record-field">
                      <span className="record-label">
                        {t('history.header.expectedSell')}
                      </span>
                      <span className="record-value">
                        {formatCNY(record.steamPrice)}
                      </span>
                    </div>
                    <div className="record-field">
                      <span className="record-label">
                        {t('history.header.expectedProfit')}
                      </span>
                      <span
                        className={
                          'record-value ' +
                          (expectedResult.profit >= 0 ? 'profit' : 'loss')
                        }
                      >
                        {expectedResult.profit >= 0 ? '+' : ''}
                        {formatCNY(expectedResult.profit)}
                      </span>
                    </div>
                    <div className="record-field">
                      <span className="record-label">
                        {t('history.header.discountRate')}
                      </span>
                      <span className="record-value">
                        {expectedResult.discountRate !== null
                          ? `${expectedResult.discountRate.toFixed(2)}%`
                          : '—'}
                      </span>
                    </div>
                    {!isCalculation && (
                      <div className="record-field">
                        <span className="record-label">
                          {t('history.header.cooldownEnd')}
                        </span>
                        <span className="record-value">
                          {formatDate(cooldownEnd)}
                        </span>
                      </div>
                    )}
                  </div>

                  {isCalculation && (
                    <div className="record-comparison">
                      <div className="record-comparison-detail">
                        {t('history.header.expectedROI')}: {expectedResult.roiPercent >= 0 ? '+' : ''}
                        {expectedResult.roiPercent.toFixed(2)}%
                        &nbsp;|&nbsp;
                        {t('history.header.discountRate')}: {expectedResult.discountRate !== null
                          ? `${expectedResult.discountRate.toFixed(2)}%`
                          : '—'}
                        &nbsp;|&nbsp;
                        {expectedResult.isProfitable
                          ? t('history.verdict.recommend')
                          : t('history.verdict.notRecommend')}
                      </div>
                    </div>
                  )}

                  {canFillActual && (
                    <div className="record-actual-row">
                      <span className="actual-label">
                        {t('history.header.actualSellPrice')}:
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="text-input actual-input"
                        placeholder={t('history.placeholder.actualPrice')}
                        value={editingId === record.id ? actualPrice : ''}
                        onChange={(e) => setActualPrice(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') confirmActualPrice(record);
                        }}
                        autoFocus={editingId === record.id}
                      />
                      <button
                        className="button-primary btn-sm"
                        onClick={() => {
                          if (editingId === record.id) {
                            confirmActualPrice(record);
                          } else {
                            startEdit(record.id);
                          }
                        }}
                      >
                        {editingId === record.id
                          ? t('history.action.confirm')
                          : t('history.action.fill')}
                      </button>
                    </div>
                  )}

                  {record.status === 'sold' && actualResult && (
                    <div className="record-comparison">
                      <div className="record-grid">
                        <div className="record-field">
                          <span className="record-label">
                            {t('history.header.actualSellPrice')}
                          </span>
                          <span className="record-value">
                            {formatCNY(record.actualSellPrice!)}
                          </span>
                        </div>
                        <div className="record-field">
                          <span className="record-label">
                            {t('history.header.actualProfit')}
                          </span>
                          <span
                            className={
                              'record-value ' +
                              (actualResult.profit >= 0 ? 'profit' : 'loss')
                            }
                          >
                            {actualResult.profit >= 0 ? '+' : ''}
                            {formatCNY(actualResult.profit)}
                          </span>
                        </div>
                        <div className="record-field">
                          <span className="record-label">
                            {t('history.header.actualDiscountRate')}
                          </span>
                          <span className="record-value">
                            {actualResult.discountRate !== null
                              ? `${actualResult.discountRate.toFixed(2)}%`
                              : '—'}
                          </span>
                        </div>
                        <div className="record-field">
                          <span className="record-label">
                            {t('history.header.deviation')}
                          </span>
                          <span className={'record-value ' + comparisonClass}>
                            {comparisonText}
                          </span>
                        </div>
                      </div>
                      <div className="record-comparison-detail">
                        {t('history.header.expectedROI')}: {expectedResult.roiPercent >= 0 ? '+' : ''}
                        {expectedResult.roiPercent.toFixed(2)}%
                        &nbsp;|&nbsp; {t('history.header.actualROI')}: {actualResult.roiPercent >= 0 ? '+' : ''}
                        {actualResult.roiPercent.toFixed(2)}%
                      </div>
                    </div>
                  )}

                  {!canFillActual && !isCalculation && record.status !== 'sold' && (
                    <div className="record-comparison">
                      <div className="record-comparison-detail">
                        {t('history.header.expectedROI')}: {expectedResult.roiPercent >= 0 ? '+' : ''}
                        {expectedResult.roiPercent.toFixed(2)}%
                        &nbsp;|&nbsp;
                        {t('history.header.discountRate')}: {expectedResult.discountRate !== null
                          ? `${expectedResult.discountRate.toFixed(2)}%`
                          : '—'}
                        &nbsp;|&nbsp;
                        {expectedResult.isProfitable
                          ? t('history.verdict.recommend')
                          : t('history.verdict.notRecommend')}
                      </div>
                    </div>
                  )}

                  <div className="record-actions">
                    {isCalculation && (
                      <button
                        className="button-primary btn-sm"
                        onClick={() => handlePurchase(record)}
                      >
                        {t('history.action.purchase')}
                      </button>
                    )}
                    <button
                      className="button-secondary btn-sm"
                      onClick={() => onDelete(record.id)}
                    >
                      {t('history.action.delete')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export default SkinRecordList;
