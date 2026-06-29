import { useTranslation } from 'react-i18next';
import type { FeeSettings, SkinCategory, SkinRecord } from '../types';
import SkinRecordList from './SkinRecordList';

interface HistoryViewProps {
  records: SkinRecord[];
  onUpdate: (id: string, updates: Partial<SkinRecord>) => void;
  onDelete: (id: string) => void;
  feeSettings: FeeSettings;
  getSeriesList?: (category: SkinCategory) => string[];
}

function HistoryView({ records, onUpdate, onDelete, feeSettings, getSeriesList }: HistoryViewProps) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="section-eyebrow-salmon">{t('history.title')}</div>
      <div className="ribbon-card">
        <div className="ribbon-card-title">{t('history.cardTitle')}</div>
        <div className="ribbon-card-body-peach">
          <SkinRecordList
            records={records}
            onUpdate={onUpdate}
            onDelete={onDelete}
            feeSettings={feeSettings}
            getSeriesList={getSeriesList}
          />
        </div>
      </div>
    </div>
  );
}

export default HistoryView;
