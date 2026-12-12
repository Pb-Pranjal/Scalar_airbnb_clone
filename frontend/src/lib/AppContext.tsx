"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, getStoredUserId, storeUserId } from "./api";
import type { Meta, User } from "./types";

type ToastKind = "success" | "error" | "info";
type HomeTab = "all" | "homes";
type HostSection = "today" | "listings";
interface ToastItem { id: number; message: string; kind: ToastKind }
export interface SearchSummary { location: string; checkIn: string; checkOut: string; guests: number }

const EMPTY_SUMMARY: SearchSummary = { location: "", checkIn: "", checkOut: "", guests: 0 };

interface Ctx {
  ready: boolean;
  user: User | null;
  users: User[];
  meta: Meta | null;
  homeTab: HomeTab;
  setHomeTab: (tab: HomeTab) => void;
  hostSection: HostSection;
  setHostSection: (s: HostSection) => void;
  searchActive: boolean;
  setSearchActive: (v: boolean) => void;
  searchSummary: SearchSummary;
  setSearchSummary: (s: SearchSummary) => void;
  searchTrigger: number;
  triggerSearch: () => void;
  resetSignal: number;
  resetHome: () => void;
  switchUser: (id: number) => void;
  toast: (message: string, kind?: ToastKind) => void;
  isWished: (card: { id: number; wishlisted: boolean }) => boolean;
  toggleWish: (card: { id: number; wishlisted: boolean }) => Promise<void>;
}

const AppContext = createContext<Ctx | null>(null);
const DEFAULT_USER_ID = 5; // seeded demo guest

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <Providers>");
  return ctx;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [wishOverrides, setWishOverrides] = useState<Record<number, boolean>>({});
  const [homeTab, setHomeTab] = useState<HomeTab>("all");
  const [hostSection, setHostSection] = useState<HostSection>("today");
  const [searchActive, setSearchActive] = useState(false);
  const [searchSummary, setSearchSummary] = useState<SearchSummary>(EMPTY_SUMMARY);
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const nextToast = useRef(1);

  const triggerSearch = useCallback(() => {
    setSearchTrigger((n) => n + 1);
  }, []);

  const resetHome = useCallback(() => {
    setHomeTab("all");
    setSearchActive(false);
    setSearchSummary(EMPTY_SUMMARY);
    setResetSignal((n) => n + 1);
  }, []);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    const id = nextToast.current++;
    setToasts((t) => [...t, { id, message, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  useEffect(() => {
    if (!getStoredUserId()) storeUserId(DEFAULT_USER_ID);
    const uid = getStoredUserId();
    Promise.all([api.users(), api.meta()])
      .then(([list, m]) => {
        setUsers(list);
        setMeta(m);
        setUser(list.find((u) => u.id === uid) ?? list[0] ?? null);
      })
      .catch((e: Error) => toast(e.message, "error"))
      .finally(() => setReady(true));
  }, [toast]);

  const switchUser = useCallback((id: number) => {
    storeUserId(id);
    setWishOverrides({});
    setUser(users.find((u) => u.id === id) ?? null);
    const u = users.find((x) => x.id === id);
    if (u) toast(`Switched to ${u.name}${u.is_host ? " (host)" : ""}`, "info");
  }, [users, toast]);

  const isWished = useCallback(
    (card: { id: number; wishlisted: boolean }) => wishOverrides[card.id] ?? card.wishlisted,
    [wishOverrides],
  );

  const toggleWish = useCallback(async (card: { id: number; wishlisted: boolean }) => {
    const next = !(wishOverrides[card.id] ?? card.wishlisted);
    setWishOverrides((w) => ({ ...w, [card.id]: next })); // optimistic
    try {
      await api.wish(card.id, next);
      toast(next ? "Saved to your wishlist" : "Removed from your wishlist");
    } catch (e) {
      setWishOverrides((w) => ({ ...w, [card.id]: !next }));
      toast((e as Error).message, "error");
    }
  }, [wishOverrides, toast]);

  const value = useMemo(
    () => ({
      ready, user, users, meta, homeTab, setHomeTab, hostSection, setHostSection,
      searchActive, setSearchActive, searchSummary, setSearchSummary,
      searchTrigger, triggerSearch, resetSignal, resetHome,
      switchUser, toast, isWished, toggleWish,
    }),
    [
      ready, user, users, meta, homeTab, hostSection,
      searchActive, searchSummary, searchTrigger, triggerSearch,
      resetSignal, resetHome, switchUser, toast, isWished, toggleWish,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`}>
            <span className="toast-dot" />
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
