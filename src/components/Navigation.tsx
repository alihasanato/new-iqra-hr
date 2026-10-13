import React from 'react';
import { IqraLogo } from './IqraLogo.js';
import { UserPlus, QrCode } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useLanguage } from '../context/LanguageContext.js';

export type ActiveTab = 'employees' | 'assets' | 'attendance' | 'salaries' | 'audit' | 'verify';

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCreateEmployee: () => void;
  onOpenVerifyModal: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  onOpenCreateEmployee,
  onOpenVerifyModal,
}) => {
  const { canEditEmployees } = useAuth();
  const { t } = useLanguage();

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'employees', label: t('nav.employees') },
    { id: 'assets', label: t('nav.assets') },
    { id: 'attendance', label: t('nav.attendance') },
    { id: 'salaries', label: t('nav.salaries') },
    { id: 'audit', label: t('nav.audit') },
    { id: 'verify', label: t('nav.verify') },
  ];

  return (
    <nav className="flex items-center justify-between gap-8 px-6 py-3 bg-slate-900 border-b border-slate-800 shrink-0">
      {/* Zone 1: Brand title & IQRA wordmark */}
      <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
        <IqraLogo size="sm" showWordmark={true} />
      </div>

      {/* Zone 2: 4–5 clean single-line text navigation links */}
      <div className="hidden md:flex items-center gap-6 text-sm font-medium">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 relative ${
                isActive
                  ? 'text-cyan-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-cyan-400 rounded-full" />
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
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-sm shadow-cyan-500/20"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{t('nav.new_employee')}</span>
          </button>
        ) : (
          <button
            onClick={onOpenVerifyModal}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <QrCode className="w-3.5 h-3.5 text-cyan-400" />
            <span>{t('nav.verify_card')}</span>
          </button>
        )}
      </div>
    </nav>
  );
};
