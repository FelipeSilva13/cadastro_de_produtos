import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiGet, apiPost } from '../api/api';
import {
  clearSession, getStoredUser, getToken, SESSION_EXPIRED_EVENT, storeSession, storeUser, type LoginResponse,
} from '../lib/auth';
import type { Operator } from '../types/sales';

interface AuthContextType {
  user: Operator | null;
  /** true enquanto confere no servidor se o token salvo ainda vale. */
  checking: boolean;
  login: (login: string, senha: string) => Promise<Operator>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Operator | null>(getStoredUser);
  const [checking, setChecking] = useState(() => getToken() !== null);

  // Ao abrir o sistema com um token salvo, confirma que ele ainda é válido.
  useEffect(() => {
    if (!getToken()) return;
    apiGet<Operator>('/auth/me')
      .then((me) => { storeUser(me); setUser(me); })
      .catch(() => { clearSession(); setUser(null); })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const onExpired = () => { clearSession(); setUser(null); };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (loginName: string, senha: string) => {
    const response = await apiPost<LoginResponse>('/auth/login', { login: loginName.trim(), senha });
    storeSession(response);
    setUser(response.usuario);
    return response.usuario;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, checking, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
