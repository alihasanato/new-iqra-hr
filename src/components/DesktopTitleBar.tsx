import React, { useState } from "react";
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Shield,
  Database,
  Lock,
  Layers,
  Globe,
  Sun,
  Moon,
  X,
  Minus,
  Maximize2,
  Square,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { useTheme } from "../context/ThemeContext.js";
import { SyncConfig } from "../types/index.js";
import { ConfirmDialog } from "./ConfirmDialog.js";

interface DesktopTitleBarProps {
  syncConfig: SyncConfig | null;
  isOfflineMode: boolean;
  onToggleOffline: () => void;
  onTriggerSync: () => void;
  onOpenSyncSettings: () => void;
  isSyncing: boolean;
}

export const DesktopTitleBar: React.FC<DesktopTitleBarProps> = ({
  syncConfig,
  isOfflineMode,
  onToggleOffline,
  onTriggerSync,
  onOpenSyncSettings,
  isSyncing,
}) => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t, isRtl } = useLanguage();
  const { theme, isDark, toggleTheme } = useTheme();
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [isMinimizedDock, setIsMinimizedDock] = useState(false);

  // Window control actions
  const handleClose = () => {
    const electron = (window as any).electronAPI;
    if (electron && typeof electron.close === "function") {
      electron.close();
    } else {
      // In web browser mode, show custom themed confirmation popup
      setIsCloseConfirmOpen(true);
    }
  };

  const handleMinimize = () => {
    const electron = (window as any).electronAPI;
    if (electron && typeof electron.minimize === "function") {
      electron.minimize();
    } else {
      // Web fallback: toggle compact minimized dock banner
      setIsMinimizedDock(!isMinimizedDock);
    }
  };

  const handleMaximize = () => {
    const electron = (window as any).electronAPI;
    if (electron && typeof electron.maximize === "function") {
      electron.maximize();
    } else {
      // Web fallback: toggle HTML full screen
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    }
  };

  return (
    <>
      <header className="h-10 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between px-3 select-none text-xs text-slate-600 dark:text-slate-400 shrink-0 z-50 transition-colors">
        {/* Side 1: Window controls & Desktop Identity */}
        <div className="flex items-center gap-3">
          {/* Electron Custom Window Buttons with Hover Icons */}
          <div
            className="flex items-center gap-2 shrink-0 group/dots"
            title="Window Controls"
          >
            {/* Close Button (Red) */}
            <button
              onClick={handleClose}
              className="w-3.5 h-3.5 rounded-full bg-rose-500 hover:bg-rose-600 text-rose-950 flex items-center justify-center transition-all shadow-xs cursor-pointer focus:outline-none"
              title={isRtl ? "إغلاق النافذة" : "Close Window"}
              aria-label="Close"
            >
              <X className="w-2.5 h-2.5 opacity-0 group-hover/dots:opacity-100 transition-opacity stroke-[3]" />
            </button>

            {/* Minimize Button (Yellow) */}
            <button
              onClick={handleMinimize}
              className="w-3.5 h-3.5 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 flex items-center justify-center transition-all shadow-xs cursor-pointer focus:outline-none"
              title={isRtl ? "تصغير النافذة" : "Minimize Window"}
              aria-label="Minimize"
            >
              <Minus className="w-2.5 h-2.5 opacity-0 group-hover/dots:opacity-100 transition-opacity stroke-[3]" />
            </button>

            {/* Maximize Button (Green) */}
            <button
              onClick={handleMaximize}
              className="w-3.5 h-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-emerald-950 flex items-center justify-center transition-all shadow-xs cursor-pointer focus:outline-none"
              title={
                isRtl ? "تكبير النافذة / ملء الشاشة" : "Maximize / Fullscreen"
              }
              aria-label="Maximize"
            >
              <Maximize2 className="w-2 h-2 opacity-0 group-hover/dots:opacity-100 transition-opacity stroke-[3]" />
            </button>
          </div>

          <div
            className={`flex items-center gap-2 border-slate-300 dark:border-slate-800 ${isRtl ? "border-r pr-3" : "border-l pl-3"}`}
          >
            <span className="font-semibold text-slate-800 dark:text-slate-200 tracking-wide flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
              <span>{t("app.desktop")}</span>
            </span>
            <span className="text-[10px] text-slate-500 font-mono">v0.0.2</span>
          </div>
        </div>

        {/* Middle: Connectivity & MongoDB Sync Controls */}
        <div className="flex items-center gap-2">
          {/* Network & Sync State */}
          <button
            onClick={onToggleOffline}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors text-[11px] border shadow-xs ${
              isOfflineMode
                ? "bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800/60 hover:bg-amber-200 dark:hover:bg-amber-950/70"
                : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/50"
            }`}
            title={
              isOfflineMode ? "تبديل للوضع المتصل" : "محاكاة وضع عدم الاتصال"
            }
          >
            {isOfflineMode ? (
              <>
                <WifiOff className="w-3 h-3 text-amber-500" />
                <span>{t("app.offline")}</span>
              </>
            ) : (
              <>
                <Wifi className="w-3 h-3 text-emerald-500" />
                <span>{t("app.online")}</span>
              </>
            )}
          </button>

          {/* Sync Trigger Button */}
          <button
            onClick={onTriggerSync}
            disabled={isSyncing || isOfflineMode}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors text-[11px] shadow-xs ${
              isSyncing
                ? "bg-cyan-100 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300 border-cyan-400 dark:border-cyan-800 animate-pulse"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-300"
            } ${isOfflineMode ? "opacity-40 cursor-not-allowed" : ""}`}
            title="مزامنة التغييرات المحلية مع قاعدة بيانات MongoDB"
          >
            <RefreshCw
              className={`w-3 h-3 text-cyan-600 dark:text-cyan-400 ${isSyncing ? "animate-spin" : ""}`}
            />
            <span>
              {isSyncing
                ? t("app.syncing")
                : syncConfig?.pendingQueueCount
                  ? `${t("app.sync_now")} (${syncConfig.pendingQueueCount})`
                  : t("app.synced")}
            </span>
          </button>

          <button
            onClick={onOpenSyncSettings}
            className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            title="إعدادات مزامنة MongoDB"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Side 2: Theme, language, and authenticated user controls */}
        <div className="flex items-center gap-2">
          {/* Light / Dark Mode Toggle Button */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 rounded text-[11px] font-medium transition-colors shadow-xs"
            title={
              isDark
                ? isRtl
                  ? "التبديل إلى الوضع النهاري (Light)"
                  : "Switch to Light Mode"
                : isRtl
                  ? "التبديل إلى الوضع الليلي (Dark)"
                  : "Switch to Dark Mode"
            }
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-cyan-600" />
            )}
            <span className="hidden sm:inline">
              {isDark
                ? isRtl
                  ? "النهاري"
                  : "Light"
                : isRtl
                  ? "الليلي"
                  : "Dark"}
            </span>
          </button>

          {/* Language Switcher Toggle */}
          <button
            onClick={() => setLanguage(language === "ar" ? "en" : "ar")}
            className="flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 rounded text-[11px] font-semibold transition-colors shadow-xs"
            title={
              language === "ar"
                ? "Switch to English"
                : "التحويل إلى اللغة العربية"
            }
          >
            <Globe className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
            <span>{language === "ar" ? "English" : "العربية"}</span>
          </button>

          <div
            className="hidden max-w-48 items-center gap-1.5 border-l border-slate-300 pl-2 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300 sm:flex"
            title={user?.email}
          >
            <Shield className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
            <span className="truncate">{user?.fullName}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-xs transition-colors hover:border-rose-400 hover:text-rose-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-rose-300"
            title={isRtl ? "تسجيل الخروج" : "Sign out"}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isRtl ? "خروج" : "Sign out"}</span>
          </button>
        </div>
      </header>

      {/* Minimized Dock Banner (Web fallback when user minimizes) */}
      {isMinimizedDock && (
        <div className="bg-amber-500 text-slate-950 text-xs px-4 py-1.5 flex items-center justify-between shrink-0 font-medium z-40">
          <span>
            {isRtl
              ? "تم تصغير النافذة إلى الشريط السفلي."
              : "Window minimized to top bar."}
          </span>
          <button
            onClick={() => setIsMinimizedDock(false)}
            className="underline font-bold text-slate-950 hover:text-white"
          >
            {isRtl ? "استعادة النافذة" : "Restore"}
          </button>
        </div>
      )}

      {/* Custom Themed Confirmation Modal for Window Close (Replaces native browser alert/confirm) */}
      <ConfirmDialog
        isOpen={isCloseConfirmOpen}
        variant="warning"
        title={
          isRtl ? "إغلاق تطبيق إقرأ للموارد البشرية" : "Close IQRA HR Portal"
        }
        message={
          isRtl
            ? "هل أنت متأكد من رغبتك في إغلاق الجلسة الحالية؟ يتم حفظ وتشفير كافة التعديلات في قاعدة بيانات SQLite المحلية تلقائياً."
            : "Are you sure you want to close this administrative session? All changes remain securely encrypted in your local SQLite store."
        }
        confirmLabel={isRtl ? "إغلاق التطبيق" : "Exit App"}
        cancelLabel={isRtl ? "البقاء في التطبيق" : "Stay"}
        onConfirm={() => {
          setIsCloseConfirmOpen(false);
          // Try to close window or navigate away
          window.close();
        }}
        onCancel={() => setIsCloseConfirmOpen(false)}
      />
    </>
  );
};
