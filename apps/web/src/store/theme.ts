import { create } from 'zustand';

export type Theme = 'dark' | 'light';

const KEY = 'psychosis.theme';

function initial(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const saved = localStorage.getItem(KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

type State = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
};

export const useTheme = create<State>((set, get) => ({
  theme: initial(),
  setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0c0908' : '#f3efe7');
    localStorage.setItem(KEY, theme);
    set({ theme });
  },
  toggle() {
    get().setTheme(get().theme === 'dark' ? 'light' : 'dark');
  },
}));

export function applyInitialTheme() {
  useTheme.getState().setTheme(useTheme.getState().theme);
}
