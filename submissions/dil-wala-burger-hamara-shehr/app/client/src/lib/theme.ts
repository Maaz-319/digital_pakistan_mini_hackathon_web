import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'hs-theme';
const listeners = new Set<() => void>();
let theme: Theme = localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';

function apply() {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0C1618' : '#FBF9EE');
}
apply();

export function setTheme(next: Theme) {
  theme = next;
  localStorage.setItem(KEY, next);
  apply();
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
/** The site is light unless someone chooses dark. The choice stays on the device. */
export const useTheme = () => useSyncExternalStore(subscribe, () => theme);
