import React from "react";
import { IqraLogo } from "../../shared/components/IqraLogo.js";
import { useNavigation } from "../hooks/useNavigation.js";
import type { ActiveTab } from "../types.js";

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const { navItems, currentPrimaryTab, navigationLabel, handleSelectNavItem } =
    useNavigation({ activeTab, onSelectTab });
  const whatsNewItem = navItems.find((item) => item.id === "whats-new");
  const primaryItems = navItems.filter((item) => item.id !== "whats-new");

  return (
    <aside className="flex h-full w-16 shrink-0 flex-col border-e border-slate-200 bg-white transition-[width] dark:border-slate-800 dark:bg-slate-900 sm:w-60">
      <div className="flex min-h-16 items-center justify-center border-b border-slate-200 px-2 dark:border-slate-800 sm:justify-start sm:px-4">
        <IqraLogo
          size="sm"
          showWordmark={false}
          className="[&>img]:w-8 sm:hidden"
        />
        <IqraLogo size="sm" showWordmark={true} className="hidden sm:flex" />
      </div>
      <nav
        aria-label={navigationLabel}
        className="flex-1 space-y-1 overflow-y-auto p-2 sm:p-3"
      >
        {primaryItems.map((item) => (
          <button
            key={item.id}
            data-tab={item.id}
            onClick={handleSelectNavItem}
            type="button"
            aria-label={item.label}
            aria-current={currentPrimaryTab === item.id ? "page" : undefined}
            className={`flex min-h-10 w-full items-center justify-center gap-3 rounded-lg px-2 text-start text-sm font-medium transition-colors sm:justify-start sm:px-3 ${
              currentPrimaryTab === item.id
                ? "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">{item.label}</span>
          </button>
        ))}
      </nav>
      {whatsNewItem && (
        <div className="shrink-0 border-t border-slate-200 p-2 dark:border-slate-800 sm:p-3">
          <button
            data-tab={whatsNewItem.id}
            onClick={handleSelectNavItem}
            type="button"
            aria-label={whatsNewItem.label}
            aria-current={
              currentPrimaryTab === whatsNewItem.id ? "page" : undefined
            }
            className={`flex min-h-10 w-full items-center justify-center gap-3 rounded-lg px-2 text-start text-sm font-medium transition-colors sm:justify-start sm:px-3 ${
              currentPrimaryTab === whatsNewItem.id
                ? "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <whatsNewItem.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">{whatsNewItem.label}</span>
          </button>
        </div>
      )}
    </aside>
  );
};
