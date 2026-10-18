import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Database,
  RefreshCw,
  Cloud,
  CheckCircle2,
  Layers,
  Server,
  Save,
  Check,
} from "lucide-react";
import { SyncConfig } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";

interface SyncSettingsPageProps {
  syncConfig: SyncConfig | null;
  onBack: () => void;
  onSaveConfig: (updated: Partial<SyncConfig>) => Promise<void>;
  onTriggerSync: () => void;
  isSyncing: boolean;
}

export const SyncSettingsPage: React.FC<SyncSettingsPageProps> = ({
  syncConfig,
  onBack,
  onSaveConfig,
  onTriggerSync,
  isSyncing,
}) => {
  const { canSync } = useAuth();
  const { t, isRtl } = useLanguage();

  const ArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  const [mongoUri, setMongoUri] = useState(syncConfig?.mongoUri || "");
  const [mongoDbName, setMongoDbName] = useState(
    syncConfig?.mongoDbName || "iqra_hr_cloud",
  );
  const [autoSync, setAutoSync] = useState(syncConfig?.autoSync ?? true);
  const [syncInterval, setSyncInterval] = useState(
    syncConfig?.syncIntervalMinutes ?? 5,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    setSaveError(null);
    try {
      await onSaveConfig({
        mongoUri,
        mongoDbName,
        autoSync,
        syncIntervalMinutes: Number(syncInterval),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to save sync config:", err);
      setSaveError(
        err instanceof Error
          ? err.message
          : isRtl
            ? "فشل حفظ إعدادات المزامنة."
            : "Failed to save synchronization settings.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shadow-xs"
            title={isRtl ? "العودة" : "Back"}
          >
            <ArrowIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>{isRtl ? "العودة" : "Back"}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/60 rounded-xl border border-cyan-200 dark:border-cyan-800/60 text-cyan-600 dark:text-cyan-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isRtl
                  ? "إعدادات المزامنة الهجينة (SQLite & MongoDB)"
                  : "Hybrid Database Architecture: SQLite & MongoDB"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isRtl
                  ? "قاعدة بيانات SQLite محلية مشفرة بـ AES-256 للعمل المكتبي دون إنترنت، مع مزامنة سحابية تلقائية مع MongoDB."
                  : "Offline-first local SQLite store with automated MongoDB Cloud replica synchronization."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onTriggerSync}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-cyan-700 dark:text-cyan-300 font-semibold rounded-xl text-xs border border-slate-200 dark:border-slate-700 transition-colors shadow-xs disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`}
            />
            <span>{isSyncing ? t("app.syncing") : t("app.sync_now")}</span>
          </button>
        </div>
      </div>

      {/* Main Settings Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 text-xs text-slate-700 dark:text-slate-300 transition-colors">
        {savedSuccess && (
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>
              {isRtl
                ? "تم حفظ إعدادات مزامنة MongoDB وتفعيلها بنجاح."
                : "Synchronization parameters saved and activated."}
            </span>
          </div>
        )}
        {saveError && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-300 font-semibold">
            {saveError}
          </div>
        )}

        {/* Architecture Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-cyan-700 dark:text-cyan-400 tracking-wider flex items-center gap-1.5">
              <Database className="w-4 h-4" /> Local Engine
            </span>
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
              SQLite (AES-256 Encrypted)
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isRtl
                ? "محرك محلي مشفر يتيح أداء كافة العمليات (CRUD) بسلاسة كاملة حتى في غياب الاتصال بالإنترنت."
                : "Embedded database enabling full offline CRUD operations without network reliance."}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 tracking-wider flex items-center gap-1.5">
              <Cloud className="w-4 h-4" /> Remote Cloud Replica
            </span>
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
              MongoDB Cloud Cluster
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isRtl
                ? "مزامنة ثنائية الاتجاه مع قاعدة بيانات MongoDB السحابية لربط النسخ المكتبية المتعددة ومطابقة السجلات."
                : `Click Sync Now to merge records between this PC and ${syncConfig?.mongoDbName || "your configured"} database in the iqra_hr_sync_records collection.`}
            </p>
          </div>
        </div>

        {/* Queue & Status Info */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-slate-500">
              {isRtl
                ? "السجلات والعمليات المحلية المعلقة بالمزامنة: "
                : "Pending local SQLite mutations: "}
            </span>
            <strong className="text-cyan-700 dark:text-cyan-400 font-mono font-bold">
              {syncConfig?.pendingQueueCount ?? 0} {isRtl ? "سجل" : "records"}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">
              {isRtl ? "آخر مزامنة ناجحة: " : "Last cloud sync: "}
            </span>
            <strong className="text-slate-800 dark:text-slate-200 font-mono">
              {syncConfig?.lastSyncTimestamp
                ? new Date(syncConfig.lastSyncTimestamp).toLocaleString()
                : isRtl
                  ? "لم تتم بعد"
                  : "Never"}
            </strong>
          </div>
        </div>

        {/* Configuration Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800"
        >
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
              {isRtl ? "عنوان اتصال MongoDB (URI)" : "MongoDB Connection URI"}
            </label>
            <input
              type="text"
              value={mongoUri}
              onChange={(e) => setMongoUri(e.target.value)}
              placeholder="mongodb+srv://admin:pass@cluster0.mongodb.net/..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
            />
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
              {isRtl
                ? "اسم قاعدة بيانات MongoDB المستهدفة"
                : "Target MongoDB Database Name"}
            </label>
            <input
              type="text"
              value={mongoDbName}
              onChange={(e) => setMongoDbName(e.target.value)}
              placeholder="iqra_hr_cloud"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <input
                type="checkbox"
                id="autoSyncCheckPage"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-cyan-500 focus:ring-0 w-4 h-4 cursor-pointer"
              />
              <label
                htmlFor="autoSyncCheckPage"
                className="text-slate-800 dark:text-slate-200 font-medium cursor-pointer text-xs"
              >
                {isRtl
                  ? "تفعيل المزامنة التلقائية عند توفر الإنترنت"
                  : "Auto-sync when online connection detected"}
              </label>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                {isRtl
                  ? "فاصل المزامنة الزمني (بالدقائق)"
                  : "Sync Interval (Minutes)"}
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={syncInterval}
                onChange={(e) => setSyncInterval(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 shadow-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl transition-colors text-xs"
            >
              {t("action.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSaving || !canSync}
              className="flex items-center gap-2 px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-colors shadow-md shadow-cyan-500/20 disabled:opacity-50 text-xs"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSaving
                  ? t("app.syncing")
                  : isRtl
                    ? "حفظ إعدادات المزامنة"
                    : "Save Sync Settings"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
