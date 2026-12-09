import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type Me } from "./api";

interface Toast {
  message: string;
  tone: "ok" | "error";
}

interface AppState {
  me: Me | null;
  error: string | null;
  refreshMe: () => void;
  notify: (message: string, tone?: Toast["tone"]) => void;
  /** Absolute URL on the public website. */
  siteUrl: (path?: string) => string;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const refreshMe = useCallback(() => {
    api
      .get<Me>("/me")
      .then((data) => {
        setMe(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(refreshMe, [refreshMe]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = useCallback((message: string, tone: Toast["tone"] = "ok") => setToast({ message, tone }), []);
  const siteUrl = useCallback(
    (path = "") => {
      const base = me?.siteUrl || import.meta.env.VITE_SITE_URL || "http://localhost:4321";
      return /^https?:/.test(path) ? path : `${base}${path}`;
    },
    [me],
  );

  return (
    <AppContext.Provider value={{ me, error, refreshMe, notify, siteUrl }}>
      {children}
      {toast && (
        <div className={`toast${toast.tone === "error" ? " toast--error" : ""}`} role="status">
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

/** Loads data from the API, with a reload function. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    setError(null);
    api
      .get<T>(path)
      .then((d) => live && setData(d))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [path, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload, setData };
}
