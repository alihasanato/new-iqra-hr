import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useTheme } from "../../context/ThemeContext.js";
import { dispatchAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

type UpdateStatus = {
  state:
    | "idle"
    | "checking"
    | "available"
    | "not-available"
    | "downloading"
    | "downloaded"
    | "error";
  version?: string;
  percent?: number;
  message?: string;
};

interface ElectronUpdateAPI {
  getVersion?: () => Promise<string>;
  getUpdateStatus?: () => Promise<UpdateStatus>;
  checkForUpdates?: () => Promise<UpdateStatus>;
  downloadUpdate?: () => Promise<unknown>;
  installUpdate?: () => Promise<void>;
  onUpdateStatus?: (callback: (status: UpdateStatus) => void) => () => void;
  close?: () => void;
  minimize?: () => void;
  maximize?: () => void;
}

interface ElectronWindow extends Window {
  electronAPI?: ElectronUpdateAPI;
}

export function useDesktopTitleBar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t, isRtl } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [isMinimizedDock, setIsMinimizedDock] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({
    state: "idle",
  });
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [appVersion, setAppVersion] = useState("");
  const manualCheckRef = useRef(false);
  const electronUpdateAPI = (window as ElectronWindow).electronAPI;

  useEffect(() => {
    if (!electronUpdateAPI) return;
    let active = true;
    const unsubscribe = electronUpdateAPI.onUpdateStatus?.((status) => {
      if (!active) return;
      setUpdateStatus(status);
      if (
        status.state === "available" ||
        status.state === "downloading" ||
        status.state === "downloaded" ||
        (manualCheckRef.current &&
          (status.state === "not-available" || status.state === "error"))
      ) {
        setIsUpdateDialogOpen(true);
      }
      if (status.state === "not-available" || status.state === "error") {
        manualCheckRef.current = false;
      }
    });

    electronUpdateAPI
      .getVersion?.()
      .then((version) => {
        if (active) setAppVersion(version);
      })
      .catch((error: unknown) =>
        console.error("Could not read application version:", error),
      );
    electronUpdateAPI
      .getUpdateStatus?.()
      .then((status) => {
        if (active) setUpdateStatus(status);
      })
      .catch((error: unknown) =>
        console.error("Could not read update status:", error),
      );

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [electronUpdateAPI]);

  const checkForUpdates = () => {
    if (!electronUpdateAPI?.checkForUpdates) return;
    manualCheckRef.current = true;
    setUpdateStatus({ state: "checking" });
    setIsUpdateDialogOpen(true);
    electronUpdateAPI.checkForUpdates().catch((error: unknown) => {
      const message =
        error instanceof Error ? error.message : t("update.error");
      setUpdateStatus({ state: "error", message });
    });
  };

  const refreshData = () => dispatchAppDataRefresh();

  const downloadUpdate = () => {
    electronUpdateAPI?.downloadUpdate?.().catch((error: unknown) => {
      const message =
        error instanceof Error ? error.message : t("update.error");
      setUpdateStatus({ state: "error", message });
    });
  };

  const installUpdate = () => {
    electronUpdateAPI?.installUpdate?.().catch((error: unknown) => {
      const message =
        error instanceof Error ? error.message : t("update.error");
      setUpdateStatus({ state: "error", message });
    });
  };

  const updateHeading = (() => {
    switch (updateStatus.state) {
      case "checking":
        return t("update.checking");
      case "available":
        return t("update.available");
      case "downloading":
        return t("update.downloading");
      case "downloaded":
        return t("update.downloaded");
      case "not-available":
        return t("update.current");
      case "error":
        return t("update.error");
      default:
        return t("update.title");
    }
  })();

  const handleClose = () => {
    if (electronUpdateAPI?.close) {
      electronUpdateAPI.close();
    } else {
      setIsCloseConfirmOpen(true);
    }
  };

  const handleMinimize = () => {
    if (electronUpdateAPI?.minimize) {
      electronUpdateAPI.minimize();
    } else {
      setIsMinimizedDock((current) => !current);
    }
  };

  const handleMaximize = () => {
    if (electronUpdateAPI?.maximize) {
      electronUpdateAPI.maximize();
    } else if (!document.fullscreenElement) {
      void document.documentElement
        .requestFullscreen()
        .catch((error: unknown) => {
          console.error("Could not enter fullscreen mode:", error);
        });
    } else if (document.exitFullscreen) {
      void document.exitFullscreen().catch((error: unknown) => {
        console.error("Could not exit fullscreen mode:", error);
      });
    }
  };

  const toggleLanguage = () => setLanguage(language === "ar" ? "en" : "ar");
  const restoreMinimizedDock = () => setIsMinimizedDock(false);
  const confirmClose = () => {
    setIsCloseConfirmOpen(false);
    window.close();
  };
  const cancelClose = () => setIsCloseConfirmOpen(false);
  const closeUpdateDialog = () => setIsUpdateDialogOpen(false);

  return {
    user,
    logout,
    language,
    t,
    isRtl,
    isDark,
    toggleTheme,
    isCloseConfirmOpen,
    isMinimizedDock,
    updateStatus,
    isUpdateDialogOpen,
    appVersion,
    electronUpdateAvailable: Boolean(electronUpdateAPI),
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
  };
}
