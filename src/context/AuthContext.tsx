import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { User } from "../types/index.js";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  can: (permission: string) => boolean;
  canViewSalary: boolean;
  canEditEmployees: boolean;
  canManageAttendance: boolean;
  canViewAudit: boolean;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const savedToken = sessionStorage.getItem("iqra_token");
    if (!savedToken) {
      setIsLoading(false);
      return;
    }

    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            `Session validation failed with status ${response.status}.`,
          );
        }
        return response.json();
      })
      .then((data) => {
        if (!data.user) {
          throw new Error("Session validation did not return a user.");
        }
        setToken(savedToken);
        setUser(data.user);
      })
      .catch((error) => {
        console.error("Session restore failed:", error);
        sessionStorage.removeItem("iqra_token");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (
    username: string,
    password: string,
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (res.status === 401) return false;
      if (!res.ok)
        throw new Error(`Login request failed with status ${res.status}.`);

      const data = await res.json();
      if (typeof data.token !== "string" || !data.user) {
        throw new Error("Login response did not include a valid session.");
      }
      sessionStorage.setItem("iqra_token", data.token);
      setToken(data.token);
      setUser(data.user);
      return true;
    } catch (err) {
      console.error("Login error:", err);
      throw err;
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    sessionStorage.removeItem("iqra_token");
  };

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(options.headers || {});
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return fetch(url, { ...options, headers });
    },
    [token],
  );

  const can = (permission: string): boolean => {
    if (!user) return false;
    if (user.role === "super_admin") return true;
    return user.permissions.includes(permission);
  };

  const canViewSalary =
    user?.role === "super_admin" ||
    user?.role === "payroll_officer" ||
    can("salary:read_sensitive");
  const canEditEmployees = can("employees:write");
  const canManageAttendance = can("attendance:manage");
  const canViewAudit = can("audit:read");

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        can,
        canViewSalary,
        canEditEmployees,
        canManageAttendance,
        canViewAudit,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
