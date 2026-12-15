import React from "react";
import { LoginPage } from "../../auth/components/LoginPage.js";
import { useAuth } from "../../context/AuthContext.js";
import { Dashboard } from "./Dashboard.js";

export const AppContent: React.FC = () => {
  const { isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading...
      </div>
    );
  }

  return user ? <Dashboard /> : <LoginPage />;
};
