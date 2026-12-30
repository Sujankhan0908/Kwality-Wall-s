import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useStore } from "@/lib/store";

export type AuthRole = "HO" | "ASM";

export interface AuthUser {
  role: AuthRole;
  name: string;
  region: string;
}

export interface SignInResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
}

interface AuthContextValue {
  currentUser: AuthUser | null;
  signIn: (username: string, password: string) => Promise<SignInResult>;
  signOut: () => void;
}

export const AUTH_STORAGE_KEY = "scoop-club-auth-session";

export function isDemoModeEnabled(): boolean {
  return import.meta.env.VITE_DEMO_MODE !== "false";
}

export function parseStoredSession(raw: string | null): AuthUser | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    const role = record["role"];
    const name = record["name"];
    const region = record["region"];
    if (role !== "HO" && role !== "ASM") return null;
    if (typeof name !== "string" || name.trim().length === 0) return null;
    if (typeof region !== "string" || region.trim().length === 0) return null;
    return {
      role,
      name: name.trim(),
      region: region.trim(),
    };
  } catch {
    return null;
  }
}

export function getStoredSession(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  const parsed = parseStoredSession(raw);
  if (!parsed && raw !== null) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }
  return parsed;
}

export function saveStoredSession(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  if (!user) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { users, activeAsmId, setActiveAsmId, settings } = useStore();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getStoredSession());

  const asmUsers = useMemo(() => users.filter((u) => u.role === "ASM"), [users]);
  const firstAsm = asmUsers[0];
  const activeAsm = useMemo(
    () => asmUsers.find((a) => a.id === activeAsmId) ?? firstAsm,
    [asmUsers, activeAsmId, firstAsm],
  );

  // Keep ASM session identity synchronized with activeAsm in the shared store
  useEffect(() => {
    if (!currentUser || currentUser.role !== "ASM" || !activeAsm) return;
    if (currentUser.name !== activeAsm.name || currentUser.region !== activeAsm.region) {
      const updated: AuthUser = {
        role: "ASM",
        name: activeAsm.name,
        region: activeAsm.region,
      };
      setCurrentUser(updated);
      saveStoredSession(updated);
    }
  }, [currentUser, activeAsm]);

  const signIn = useCallback(
    async (username: string, password: string): Promise<SignInResult> => {
      const normalized = username.trim().toUpperCase();

      if (normalized === "HO" && password === "123456") {
        const user: AuthUser = {
          role: "HO",
          name: settings.adminName || "HO Sales Excellence",
          region: "National",
        };
        saveStoredSession(user);
        setCurrentUser(user);
        return { ok: true, user };
      }

      if (normalized === "ASM" && password === "123456") {
        if (!firstAsm) {
          return { ok: false, error: "Wrong username or password" };
        }
        setActiveAsmId(firstAsm.id);
        const user: AuthUser = {
          role: "ASM",
          name: firstAsm.name,
          region: firstAsm.region,
        };
        saveStoredSession(user);
        setCurrentUser(user);
        return { ok: true, user };
      }

      return { ok: false, error: "Wrong username or password" };
    },
    [firstAsm, setActiveAsmId, settings.adminName],
  );

  const signOut = useCallback(() => {
    saveStoredSession(null);
    setCurrentUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      signIn,
      signOut,
    }),
    [currentUser, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
