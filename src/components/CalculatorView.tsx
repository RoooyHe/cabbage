import type { SkinCategory, SkinRecord } from '../types';
import SkinEntryForm from './SkinEntryForm';

interface CalculatorViewProps {
  onAdd: (record: SkinRecord) => void;
  defaultCooldownDays: number;
  getSeriesList?: (category: SkinCategory) => string[];
  getSkinNameList?: (category: SkinCategory, series: string) => string[];
}

function CalculatorView({ onAdd, defaultCooldownDays, getSeriesList, getSkinNameList }: CalculatorViewProps) {
  return (
    <SkinEntryForm
      onAdd={onAdd}
      defaultCooldownDays={defaultCooldownDays}
      getSeriesList={getSeriesList}
      getSkinNameList={getSkinNameList}
    />
  );
}

export default CalculatorView;
