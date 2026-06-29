import { useTranslation } from 'react-i18next';
import type { ViewType } from '../types';

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
}

const NAV_ITEMS: { view: ViewType; labelKey: string }[] = [
  { view: 'calculator', labelKey: 'sidebar.calculator' },
  { view: 'history', labelKey: 'sidebar.history' },
  { view: 'params', labelKey: 'sidebar.params' },
  { view: 'settings', labelKey: 'sidebar.settings' },
];

function Sidebar({ currentView, onNavigate }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <nav className="sidebar">
      {NAV_ITEMS.map(({ view, labelKey }) => (
        <button
          key={view}
          className={'sidebar-item' + (currentView === view ? ' active' : '')}
          onClick={() => onNavigate(view)}
        >
          {t(labelKey)}
        </button>
      ))}
    </nav>
  );
}

export default Sidebar;
