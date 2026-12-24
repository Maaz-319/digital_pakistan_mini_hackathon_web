import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Role } from '../../../shared/rules.ts';
import { api, forgetResponses, post, type Meta, type User } from './api.ts';

interface Ctx {
  user: User | null;
  ready: boolean;
  meta: Meta | null;
  unread: number;
  setUser: (u: User | null) => void;
  logout: () => Promise<void>;
  refreshUnread: () => void;
  reloadMeta: () => void;
}
const C = createContext<Ctx>(null!);
export const useSession = () => useContext(C);
export const homeFor = (r: Role) => (r === 'ADMIN' ? '/admin' : r === 'OFFICER' ? '/officer' : '/dashboard');

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  // Answers such as “you can confirm this” belong to one account.
  const setUser = useCallback((u: User | null) => { forgetResponses(); setUserState(u); }, []);
  const [ready, setReady] = useState(false);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [unread, setUnread] = useState(0);

  const reloadMeta = useCallback(() => {
    api<Meta>('/meta').then(setMeta).catch(() => {});
  }, []);
  useEffect(() => {
    reloadMeta();
    api<{ user: User | null }>('/auth/me').then((r) => setUserState(r.user)).catch(() => {}).finally(() => setReady(true));
  }, [reloadMeta]);

  const id = user?.id;
  const areaNote = useRef(0);
  const refreshUnread = useCallback(() => {
    if (id) api<{ unread: number; items: { id: number; type: string; readAt: number | null }[] }>('/notifications').then((r) => {
      setUnread(r.unread);
      // The administrator answered about this person's home area, so the account and the list of areas changed.
      const n = r.items.find((x) => !x.readAt && x.type.startsWith('AREA_'))?.id ?? 0;
      if (n > areaNote.current) {
        areaNote.current = n;
        reloadMeta();
        api<{ user: User | null }>('/auth/me').then((m) => m.user?.id === id && setUserState(m.user)).catch(() => {});
      }
    }).catch(() => {});
    else setUnread(0);
  }, [id, reloadMeta]);
  useEffect(() => {
    refreshUnread();
    if (!id) return;
    // Light polling, paused while the tab is in the background.
    const h = setInterval(() => document.visibilityState === 'visible' && refreshUnread(), 45_000);
    return () => clearInterval(h);
  }, [id, refreshUnread]);

  const logout = useCallback(async () => {
    await post('/auth/logout').catch(() => {});
    setUser(null);
  }, [setUser]);
  const value = useMemo(() => ({ user, ready, meta, unread, setUser, logout, refreshUnread, reloadMeta }), [user, ready, meta, unread, setUser, logout, refreshUnread, reloadMeta]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
