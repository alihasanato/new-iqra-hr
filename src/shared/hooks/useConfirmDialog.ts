import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Info, Trash2 } from "lucide-react";
import type { ConfirmDialogProps } from "../components/ConfirmDialog.js";
import { useLanguage } from "../../context/LanguageContext.js";

type ConfirmVariant = NonNullable<ConfirmDialogProps["variant"]>;

const icons = {
  danger: Trash2,
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle2,
};

const badgeColors: Record<ConfirmVariant, string> = {
  danger: "bg-rose-950/50 border-rose-800/60 text-rose-400",
  warning: "bg-amber-950/50 border-amber-800/60 text-amber-400",
  info: "bg-cyan-950/50 border-cyan-800/60 text-cyan-400",
  success: "bg-emerald-950/50 border-emerald-800/60 text-emerald-400",
};

const confirmBtnColors: Record<ConfirmVariant, string> = {
  danger: "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30",
  warning: "bg-amber-600 hover:bg-amber-500 text-white shadow-amber-900/30",
  info: "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-900/30",
  success:
    "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30",
};

export function useConfirmDialog({
  isOpen,
  variant = "danger",
  onCancel,
}: Pick<ConfirmDialogProps, "isOpen" | "variant" | "onCancel">) {
  const { t, isRtl } = useLanguage();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  return {
    t,
    isRtl,
    Icon: icons[variant],
    badgeColor: badgeColors[variant],
    confirmButtonColor: confirmBtnColors[variant],
  };
}
