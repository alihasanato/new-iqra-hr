import React, { useState } from "react";
import {
  Database,
  Lock,
  Shield,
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
import { ConfirmDialog } from "./ConfirmDialog.js";

export const DesktopTitleBar: React.FC = () => {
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
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 border-slate-300 dark:border-slate-800 ps-3`}
          >
            <span className="font-semibold text-slate-800 dark:text-slate-200 tracking-wide flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
              <span>{t("app.desktop")}</span>
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              {t("app.version")}
            </span>
          </div>

          {/* Light / Dark Mode Toggle Button */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 rounded text-[11px] font-medium transition-colors shadow-xs"
            title={
              isDark
                ? isRtl
                  ? "التبديل إلى الوضع المزعج"
                  : "Switch to Annoying Mode"
                : isRtl
                  ? "التبديل إلى الوضع المريح"
                  : "Switch to Comfort Mode"
            }
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-cyan-600" />
            )}
            <span className="hidden sm:inline">
              {isDark ? (isRtl ? "نهاري" : "Light") : isRtl ? "ليلي" : "Dark"}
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
        </div>

        {/* Side 2: Theme, language, and authenticated user controls */}
        <div className="flex items-center gap-2">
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
          isRtl ? "إغلاق تطبيق اقرأ للموارد البشرية" : "Close IQRA HR Portal"
        }
        message={
          isRtl
            ? "هل أنت متأكد من رغبتك في إغلاق الجلسة الحالية؟ تحفظ جميع التعديلات في قاعدة بيانات MongoDB."
            : "Are you sure you want to close this administrative session? Changes are stored in the MongoDB database."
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
