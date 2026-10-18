import React, { useState } from "react";
import {
  X,
  Database,
  RefreshCw,
  Cloud,
  CheckCircle2,
  Layers,
  Sliders,
  ShieldCheck,
  Server,
} from "lucide-react";
import { SyncConfig } from "../types/index.js";
import { useAuth } from "../context/AuthContext.js";

interface SyncSettingsModalProps {
  syncConfig: SyncConfig | null;
  onClose: () => void;
  onSaveConfig: (updated: Partial<SyncConfig>) => Promise<void>;
  onTriggerSync: () => void;
  isSyncing: boolean;
}

export const SyncSettingsModal: React.FC<SyncSettingsModalProps> = ({
  syncConfig,
  onClose,
  onSaveConfig,
  onTriggerSync,
  isSyncing,
}) => {
  const { canSync } = useAuth();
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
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
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/60 rounded-lg border border-cyan-800/60 text-cyan-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                Hybrid Architecture: SQLite & MongoDB Sync
              </h2>
              <p className="text-xs text-slate-400">
                Offline-first local SQLite engine with automated MongoDB Cloud
                replication.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form
          onSubmit={handleSave}
          className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300"
        >
          {savedSuccess && (
            <div className="p-3 bg-emerald-950/50 border border-emerald-800 rounded-lg text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Synchronization parameters saved and activated.</span>
            </div>
          )}

          {/* Architecture Card */}
          <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider flex items-center gap-1">
                <Database className="w-3.5 h-3.5" /> Local Engine
              </span>
              <div className="font-semibold text-slate-200">
                SQLite (AES-256)
              </div>
              <div className="text-[11px] text-slate-400">
                Full offline CRUD without internet
              </div>
            </div>

            <div className="space-y-1 border-l border-slate-800 pl-3">
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5" /> Cloud Replica
              </span>
              <div className="font-semibold text-slate-200">
                MongoDB Cluster
              </div>
              <div className="text-[11px] text-slate-400">
                Automatic multi-device synchronization
              </div>
            </div>
          </div>

          {/* Connection Settings */}
          <div className="space-y-3">
            <div>
              <label className="block text-slate-400 mb-1">
                MongoDB Connection URI
              </label>
              <input
                type="text"
                value={mongoUri}
                onChange={(e) => setMongoUri(e.target.value)}
                placeholder="mongodb+srv://user:pass@cluster.mongodb.net/..."
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">
                MongoDB Target Database Name
              </label>
              <input
                type="text"
                value={mongoDbName}
                onChange={(e) => setMongoDbName(e.target.value)}
                placeholder="iqra_hr_cloud"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="flex items-center gap-2 pt-4">
                <input
                  type="checkbox"
                  id="autoSyncCheck"
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-0 w-4 h-4"
                />
                <label
                  htmlFor="autoSyncCheck"
                  className="text-slate-300 font-medium cursor-pointer"
                >
                  Auto-sync when online
                </label>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Sync Interval (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={syncInterval}
                  onChange={(e) => setSyncInterval(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Queue & Status Info */}
          <div className="p-3 bg-slate-950/60 rounded border border-slate-800 text-[11px] flex items-center justify-between text-slate-400">
            <div>
              <span>Pending Local SQLite mutations: </span>
              <strong className="text-cyan-400 font-mono">
                {syncConfig?.pendingQueueCount ?? 0} records
              </strong>
            </div>
            <div>
              <span>Last cloud sync: </span>
              <strong className="text-slate-300 font-mono">
                {syncConfig?.lastSyncTimestamp
                  ? new Date(syncConfig.lastSyncTimestamp).toLocaleTimeString()
                  : "Never"}
              </strong>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onTriggerSync}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded text-xs border border-slate-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`}
              />
              <span>
                {isSyncing ? "Synchronizing..." : "Sync Now (Force Push/Pull)"}
              </span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || !canSync}
                className="px-4 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold rounded text-xs disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Configuration"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
