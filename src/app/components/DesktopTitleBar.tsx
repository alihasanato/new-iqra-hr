import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import {
  CheckCircle2,
  Download,
  Lock,
  Shield,
  Globe,
  Sun,
  Moon,
  X,
  Minus,
  Maximize2,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog.js";
import { useDesktopTitleBar } from "../hooks/useDesktopTitleBar.js";

export const DesktopTitleBar: React.FC = () => {
  const {
    user,
    logout,
    language,
    t,
    isRtl,
    isDark,
    toggleTheme,
    isCloseConfirmOpen,
    isMinimizedDock,
    appVersion,
    updateStatus,
    isUpdateDialogOpen,
    electronUpdateAvailable,
    checkForUpdates,
    refreshData,
    downloadUpdate,
    installUpdate,
    updateHeading,
    handleClose,
    handleMinimize,
    handleMaximize,
    toggleLanguage,
    restoreMinimizedDock,
    confirmClose,
    cancelClose,
    closeUpdateDialog,
  } = useDesktopTitleBar();

  return (
    <>
      <header className="app-drag-region h-10 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between px-3 select-none text-xs text-slate-600 dark:text-slate-400 shrink-0 z-50 transition-colors">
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
              title={getTranslation(
                "ui.inline.close_window",
                isRtl ? "ar" : "en",
              )}
              aria-label="Close"
            >
              <X className="w-2.5 h-2.5 opacity-0 group-hover/dots:opacity-100 transition-opacity stroke-[3]" />
            </button>

            {/* Minimize Button (Yellow) */}
            <button
              onClick={handleMinimize}
              className="w-3.5 h-3.5 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 flex items-center justify-center transition-all shadow-xs cursor-pointer focus:outline-none"
              title={getTranslation(
                "ui.inline.minimize_window",
                isRtl ? "ar" : "en",
              )}
              aria-label="Minimize"
            >
              <Minus className="w-2.5 h-2.5 opacity-0 group-hover/dots:opacity-100 transition-opacity stroke-[3]" />
            </button>

            {/* Maximize Button (Green) */}
            <button
              onClick={handleMaximize}
              className="w-3.5 h-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-emerald-950 flex items-center justify-center transition-all shadow-xs cursor-pointer focus:outline-none"
              title={getTranslation(
                "ui.inline.maximize_fullscreen",
                isRtl ? "ar" : "en",
              )}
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
            {appVersion && (
              <span className="text-[10px] text-slate-500 font-mono">
                v{appVersion}
              </span>
            )}
          </div>
          {electronUpdateAvailable && (
            <button
              type="button"
              onClick={checkForUpdates}
              disabled={updateStatus.state === "checking"}
              className="flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-50"
              title={t("update.check")}
              aria-label={t("update.check")}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400 ${
                  updateStatus.state === "checking" ? "animate-spin" : ""
                }`}
              />
              <span className="hidden md:inline">{t("update.check")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={refreshData}
            className="flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-cyan-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            title={t("action.refresh_data")}
            aria-label={t("action.refresh_data")}
          >
            <RefreshCw className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="hidden md:inline">{t("action.refresh_data")}</span>
          </button>

          {/* Light / Dark Mode Toggle Button */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 rounded text-[11px] font-medium transition-colors shadow-xs"
            title={
              isDark
                ? getTranslation(
                    "ui.inline.switch_to_annoying_mode",
                    isRtl ? "ar" : "en",
                  )
                : getTranslation(
                    "ui.inline.switch_to_comfort_mode",
                    isRtl ? "ar" : "en",
                  )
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
                ? getTranslation("ui.inline.light", isRtl ? "ar" : "en")
                : getTranslation("ui.inline.dark", isRtl ? "ar" : "en")}
            </span>
          </button>

          {/* Language Switcher Toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 rounded text-[11px] font-semibold transition-colors shadow-xs"
            title={
              language === "ar"
                ? t("language.switch_to_english")
                : t("language.switch_to_arabic")
            }
          >
            <Globe className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
            <span>
              {language === "ar"
                ? t("language.name_english")
                : t("language.name_arabic")}
            </span>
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
            title={getTranslation("ui.inline.sign_out", isRtl ? "ar" : "en")}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>
              {getTranslation("ui.inline.sign_out.d743d0", isRtl ? "ar" : "en")}
            </span>
          </button>
        </div>
      </header>

      {/* Minimized Dock Banner (Web fallback when user minimizes) */}
      {isMinimizedDock && (
        <div className="bg-amber-500 text-slate-950 text-xs px-4 py-1.5 flex items-center justify-between shrink-0 font-medium z-40">
          <span>
            {getTranslation(
              "ui.inline.window_minimized_to_top_bar",
              isRtl ? "ar" : "en",
            )}
          </span>
          <button
            onClick={restoreMinimizedDock}
            className="underline font-bold text-slate-950 hover:text-white"
          >
            {getTranslation("ui.inline.restore", isRtl ? "ar" : "en")}
          </button>
        </div>
      )}

      {/* Custom Themed Confirmation Modal for Window Close (Replaces native browser alert/confirm) */}
      <ConfirmDialog
        isOpen={isCloseConfirmOpen}
        variant="warning"
        title={getTranslation(
          "ui.inline.close_iqra_hr_portal",
          isRtl ? "ar" : "en",
        )}
        message={getTranslation(
          "ui.inline.are_you_sure_you_want_to_close_this_administrati",
          isRtl ? "ar" : "en",
        )}
        confirmLabel={getTranslation("ui.inline.exit_app", isRtl ? "ar" : "en")}
        cancelLabel={getTranslation("ui.inline.stay", isRtl ? "ar" : "en")}
        onConfirm={confirmClose}
        onCancel={cancelClose}
      />

      {isUpdateDialogOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="update-dialog-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-cyan-50 p-3 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                {updateStatus.state === "downloaded" ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : updateStatus.state === "checking" ||
                  updateStatus.state === "downloading" ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="update-dialog-title" className="text-base font-bold">
                  {updateHeading}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {updateStatus.state === "available"
                    ? t("update.available_message").replace(
                        "{version}",
                        updateStatus.version || "",
                      )
                    : updateStatus.state === "downloading"
                      ? t("update.downloading_message")
                      : updateStatus.state === "downloaded"
                        ? t("update.downloaded_message")
                        : updateStatus.state === "not-available"
                          ? t("update.current_message")
                          : updateStatus.state === "error"
                            ? updateStatus.message || t("update.error_message")
                            : t("update.wait_message")}
                </p>
              </div>
            </div>
            {updateStatus.state === "downloading" && (
              <div className="mt-5">
                <div
                  className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={updateStatus.percent ?? 0}
                >
                  <div
                    className="h-full rounded-full bg-cyan-500 transition-[width]"
                    style={{ width: `${updateStatus.percent ?? 0}%` }}
                  />
                </div>
                <p className="mt-1 text-end text-xs text-slate-500">
                  {updateStatus.percent ?? 0}%
                </p>
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              {updateStatus.state === "available" && (
                <>
                  <button
                    type="button"
                    onClick={closeUpdateDialog}
                    className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-800"
                  >
                    {t("action.later")}
                  </button>
                  <button
                    type="button"
                    onClick={downloadUpdate}
                    className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    {t("update.download")}
                  </button>
                </>
              )}
              {updateStatus.state === "downloaded" && (
                <>
                  <button
                    type="button"
                    onClick={closeUpdateDialog}
                    className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-800"
                  >
                    {t("action.later")}
                  </button>
                  <button
                    type="button"
                    onClick={installUpdate}
                    className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    {t("update.restart")}
                  </button>
                </>
              )}
              {(updateStatus.state === "checking" ||
                updateStatus.state === "downloading" ||
                updateStatus.state === "not-available" ||
                updateStatus.state === "error") && (
                <button
                  type="button"
                  onClick={closeUpdateDialog}
                  className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-800"
                >
                  {t("action.close")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
