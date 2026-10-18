import React from 'react';
import { IqraLogo } from './IqraLogo.js';
import { UserPlus, QrCode } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useLanguage } from '../context/LanguageContext.js';

export type ActiveTab = 
  | 'employees' 
  | 'assets' 
  | 'attendance' 
  | 'salaries' 
  | 'audit' 
  | 'verify'
  | 'employee-detail'
  | 'employee-form'
  | 'employee-custody'
  | 'employee-card'
  | 'sync-settings'
  | 'import-csv'
  | 'users';

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCreateEmployee: () => void;
  onOpenVerify: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  onOpenCreateEmployee,
  onOpenVerify,
}) => {
  const { canEditEmployees, can } = useAuth();
  const { t } = useLanguage();

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'employees', label: t('nav.employees') },
    { id: 'assets', label: t('nav.assets') },
    { id: 'attendance', label: t('nav.attendance') },
    { id: 'salaries', label: t('nav.salaries') },
    { id: 'audit', label: t('nav.audit') },
    { id: 'verify', label: t('nav.verify') },
  ];
  if (can('users:manage')) {
    navItems.push({ id: 'users', label: t('nav.users', 'Users') });
  }

  // Map subpages to their primary parent tab for highlighting
  const currentPrimaryTab = 
    activeTab === 'employee-detail' || activeTab === 'employee-form' || activeTab === 'employee-card' || activeTab === 'import-csv'
      ? 'employees'
      : activeTab === 'employee-custody'
      ? 'assets'
      : activeTab;

  return (
    <nav className="flex items-center justify-between gap-8 px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 transition-colors">
      {/* Zone 1: Brand title & IQRA wordmark */}
      <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
        <IqraLogo size="sm" showWordmark={true} />
      </div>

      {/* Zone 2: 4–5 clean single-line text navigation links */}
      <div className="hidden md:flex items-center gap-6 text-sm font-medium">
        {navItems.map((item) => {
          const isActive = currentPrimaryTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 relative cursor-pointer ${
                isActive
                  ? 'text-cyan-700 dark:text-cyan-400 font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-cyan-500 rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        {canEditEmployees ? (
          <button
            onClick={onOpenCreateEmployee}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-sm shadow-cyan-500/20 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{t('nav.new_employee')}</span>
          </button>
        ) : (
          <button
            onClick={onOpenVerify}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>{t('nav.verify_card')}</span>
          </button>
        )}
      </div>
    </nav>
  );
};
