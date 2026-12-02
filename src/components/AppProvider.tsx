"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, type Me, type ProviderDTO } from "@/lib/client";
import { I18N, type Lang } from "@/lib/i18n";

export type AuthRole = "client" | "provider" | "admin";
export type AuthMode = "login" | "register";

type AuthRequest = { role: AuthRole; mode: AuthMode; next?: string; onSuccess?: () => void };

type Ctx = {
  user: Me | null;
  refreshUser: () => Promise<Me | null>;
  setUser: (u: Me | null) => void;
  lang: Lang;
  toggleLang: () => void;
  t: (key: keyof (typeof I18N)["fr"]) => string;
  toast: (msg: string) => void;
  auth: AuthRequest | null;
  openAuth: (role?: AuthRole, mode?: AuthMode, opts?: { next?: string; onSuccess?: () => void }) => void;
  closeAuth: () => void;
  legal: ProviderDTO | null;
  openLegal: (p: ProviderDTO) => void;
  closeLegal: () => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp doit être utilisé dans <AppProvider>");
  return c;
}

type Toast = { id: number; msg: string; leaving: boolean };

export function AppProvider({ initialUser, children }: { initialUser: Me | null; children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(initialUser);
  const [lang, setLang] = useState<Lang>("fr");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [auth, setAuth] = useState<AuthRequest | null>(null);
  const [legal, setLegal] = useState<ProviderDTO | null>(null);
  const toastId = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem("nhanik_lang");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- préférence locale lue après hydratation
    if (saved === "ar" || saved === "fr") setLang(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("rtl", lang === "ar");
  }, [lang]);

  const toast = useCallback((msg: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, leaving: false }]);
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 3200);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3450);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: u } = await api<{ user: Me | null }>("/api/auth/me");
      setUser(u);
      return u;
    } catch {
      return null;
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang((l) => {
      const next = l === "fr" ? "ar" : "fr";
      localStorage.setItem("nhanik_lang", next);
      toast(next === "ar" ? "تم التبديل إلى الدارجة المغربية" : "Langue basculée en Français");
      return next;
    });
  }, [toast]);

  const value = useMemo<Ctx>(
    () => ({
      user,
      setUser,
      refreshUser,
      lang,
      toggleLang,
      t: (key) => I18N[lang][key] ?? I18N.fr[key],
      toast,
      auth,
      openAuth: (role = "client", mode = "login", opts) => setAuth({ role, mode, ...opts }),
      closeAuth: () => setAuth(null),
      legal,
      openLegal: setLegal,
      closeLegal: () => setLegal(null),
    }),
    [user, refreshUser, lang, toggleLang, toast, auth, legal],
  );

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast" style={t.leaving ? { opacity: 0 } : undefined}>
            {t.msg}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}
