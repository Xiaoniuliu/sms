const AUTH_USERNAME_KEY = "sms.auth.username";
const AUTH_TOKEN_KEY = "sms.auth.token";

export interface StoredAuthSession {
  username: string;
  token: string;
}

export function getStoredAuthSession(): StoredAuthSession | null {
  const username = window.localStorage.getItem(AUTH_USERNAME_KEY)?.trim() || "";
  const token = window.localStorage.getItem(AUTH_TOKEN_KEY)?.trim() || "";
  if (!username || !token) {
    return null;
  }
  return { username, token };
}

export function getStoredUsername() {
  return getStoredAuthSession()?.username || "";
}

export function getStoredToken() {
  return getStoredAuthSession()?.token || "";
}

export function setStoredAuthSession(session: StoredAuthSession) {
  window.localStorage.setItem(AUTH_USERNAME_KEY, session.username.trim());
  window.localStorage.setItem(AUTH_TOKEN_KEY, session.token.trim());
}

export function clearStoredAuthSession() {
  window.localStorage.removeItem(AUTH_USERNAME_KEY);
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}
