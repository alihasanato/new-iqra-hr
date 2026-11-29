import React, { useEffect } from "react";
import { AlertTriangle, Trash2, Info, CheckCircle2, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext.js";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info" | "success";
  showConfirm?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = "danger",
  showConfirm = true,
  onConfirm,
  onCancel,
}) => {
  const { t, isRtl } = useLanguage();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const icons = {
    danger: <Trash2 className="w-6 h-6 text-rose-500" />,
    warning: <AlertTriangle className="w-6 h-6 text-amber-500" />,
    info: <Info className="w-6 h-6 text-cyan-400" />,
    success: <CheckCircle2 className="w-6 h-6 text-emerald-400" />,
  };

  const badgeColors = {
    danger: "bg-rose-950/50 border-rose-800/60 text-rose-400",
    warning: "bg-amber-950/50 border-amber-800/60 text-amber-400",
    info: "bg-cyan-950/50 border-cyan-800/60 text-cyan-400",
    success: "bg-emerald-950/50 border-emerald-800/60 text-emerald-400",
  };

  const confirmBtnColors = {
    danger: "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30",
    warning: "bg-amber-600 hover:bg-amber-500 text-white shadow-amber-900/30",
    info: "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-900/30",
    success:
      "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30",
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 dark:bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-4">
          <div
            className={`p-3 rounded-xl border shrink-0 ${badgeColors[variant]}`}
          >
            {icons[variant]}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {message}
            </p>
          </div>

          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          >
            {cancelLabel || t("action.cancel", "Cancel")}
          </button>
          {showConfirm && (
            <button
              type="button"
              onClick={onConfirm}
              className={`px-4 py-2 text-xs font-bold rounded-lg shadow-md transition-all ${confirmBtnColors[variant]}`}
            >
              {confirmLabel || t("action.confirm_delete", "Confirm")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
