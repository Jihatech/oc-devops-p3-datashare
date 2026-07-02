import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as api from '../api/client';

interface AuthState {
  email: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(api.getEmail());
  const [token, setToken] = useState<string | null>(api.getToken());

  const value = useMemo<AuthState>(
    () => ({
      email,
      isAuthenticated: !!token,
      async login(mail, password) {
        const res = await api.login(mail, password);
        api.setSession(res.accessToken, res.user.email);
        setToken(res.accessToken);
        setEmail(res.user.email);
      },
      async register(mail, password) {
        const res = await api.register(mail, password);
        api.setSession(res.accessToken, res.user.email);
        setToken(res.accessToken);
        setEmail(res.user.email);
      },
      logout() {
        api.setSession(null, null);
        setToken(null);
        setEmail(null);
      },
    }),
    [email, token],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return ctx;
}
