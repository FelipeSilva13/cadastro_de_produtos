import type { Operator } from '../types/sales';

/**
 * Sessão de login guardada só nesta aba (sessionStorage): fechar o navegador
 * encerra a sessão, o que é mais seguro em computadores de caixa compartilhados.
 */
const TOKEN_KEY = 'sysvendas-token';
const USER_KEY = 'sysvendas-usuario';

/** Disparado quando o backend responde 401 (token expirado, inválido ou usuário desativado). */
export const SESSION_EXPIRED_EVENT = 'sysvendas:sessao-expirada';

export interface LoginResponse {
  token: string;
  expiraEm: string;
  usuario: Operator;
}

export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): Operator | null {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw && getToken() ? (JSON.parse(raw) as Operator) : null;
  } catch {
    return null;
  }
}

export function storeSession(response: LoginResponse) {
  sessionStorage.setItem(TOKEN_KEY, response.token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(response.usuario));
}

export function storeUser(user: Operator) {
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export const isAdmin = (user: Pick<Operator, 'perfil'> | null | undefined) => user?.perfil === 'ADMIN';
