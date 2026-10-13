import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types/index.js';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password?: string) => Promise<boolean>;
  logout: () => void;
  switchDemoRole: (role: Role) => Promise<void>;
  can: (permission: string) => boolean;
  canViewSalary: boolean;
  canEditEmployees: boolean;
  canManageAttendance: boolean;
  canViewAudit: boolean;
  canSync: boolean;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Predefined demo accounts
const DEMO_CREDENTIALS: Record<Role, { username: string; label: string }> = {
  super_admin: { username: 'admin', label: 'Super Admin (Dr. Tariq)' },
  hr_manager: { username: 'hr_manager', label: 'HR Manager (Layla Al-Khatib)' },
  payroll_officer: { username: 'payroll', label: 'Payroll Officer (Omar Farooq)' },
  auditor: { username: 'auditor', label: 'Auditor (Nour El-Din)' },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize with super_admin session by default for instant smooth access
  useEffect(() => {
    const savedToken = localStorage.getItem('iqra_token');
    if (savedToken) {
      setToken(savedToken);
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then(res => res.json())
        .then(data => {
          if (data.user) {
            setUser(data.user);
          } else {
            loginAs('admin', 'Admin@12345');
          }
        })
        .catch(() => loginAs('admin', 'Admin@12345'))
        .finally(() => setIsLoading(false));
    } else {
      loginAs('admin', 'Admin@12345').finally(() => setIsLoading(false));
    }
  }, []);

  const loginAs = async (username: string, password = 'Admin@12345'): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) return false;

      const data = await res.json();
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('iqra_token', data.token);
      return true;
    } catch (err) {
      console.error('Login error:', err);
      return false;
    }
  };

  const switchDemoRole = async (role: Role) => {
    setIsLoading(true);
    const cred = DEMO_CREDENTIALS[role];
    const passwordMap: Record<Role, string> = {
      super_admin: 'Admin@12345',
      hr_manager: 'Manager@12345',
      payroll_officer: 'Payroll@12345',
      auditor: 'Auditor@12345',
    };
    await loginAs(cred.username, passwordMap[role]);
    setIsLoading(false);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('iqra_token');
  };

  const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(url, { ...options, headers });
  };

  const can = (permission: string): boolean => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    return user.permissions.includes(permission);
  };

  const canViewSalary = user?.role === 'super_admin' || user?.role === 'payroll_officer' || can('salary:read_sensitive');
  const canEditEmployees = can('employees:write');
  const canManageAttendance = can('attendance:manage');
  const canViewAudit = can('audit:read');
  const canSync = can('system:sync');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login: (u, p) => loginAs(u, p || 'Admin@12345'),
        logout,
        switchDemoRole,
        can,
        canViewSalary,
        canEditEmployees,
        canManageAttendance,
        canViewAudit,
        canSync,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
