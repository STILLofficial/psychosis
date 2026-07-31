import { create } from 'zustand';

export type Track = { id: string; title: string; mood: string };

export const TRACKS: Track[] = [
  { id: 'lamp-on-the-floor-a', title: 'Lamp On the Floor', mood: '메인' },
  { id: 'quiet-in-the-room-a', title: 'Quiet in the Room', mood: '당신의 일지' },
  { id: 'kitchen-light-fade-a', title: 'Kitchen Light Fade', mood: '나의 일지' },
  { id: 'split-frame-a', title: 'Split Frame', mood: '영화' },
  { id: 'a-box-of-sunflowers-a', title: 'A Box Of Sunflowers', mood: '회복' },
  { id: 'velvet-checkmate-a', title: 'Velvet Checkmate', mood: '아카이브' },
  { id: 'kitchen-window-credits-b', title: 'Kitchen Window Credits', mood: '제작진' },
];

export const ROUTE_TRACK: Record<string, string> = {
  '/': 'lamp-on-the-floor-a',
  '/movie': 'split-frame-a',
  '/my-diary': 'kitchen-light-fade-a',
  '/your-diary': 'quiet-in-the-room-a',
  '/recovery': 'a-box-of-sunflowers-a',
  '/archive': 'velvet-checkmate-a',
  '/crew': 'kitchen-window-credits-b',
};

const CDN = (import.meta.env.VITE_CDN_BASE ?? '').replace(/\/$/, '');
export const trackSrc = (id: string, ext: 'opus' | 'm4a') => `${CDN}/audio/${id}.${ext}`;

const KEY = 'psychosis.bgm';
const savedEnabled = typeof window !== 'undefined' && localStorage.getItem(KEY) === 'on';

type State = {
  enabled: boolean;
  trackId: string;
  volume: number;
  userPicked: boolean;
  enable: () => void;
  disable: () => void;
  toggle: () => void;
  setTrack: (id: string, byUser?: boolean) => void;
  setVolume: (v: number) => void;
  syncRoute: (path: string) => void;
};

export const useAudio = create<State>((set, get) => ({
  enabled: savedEnabled,
  trackId: TRACKS[0]!.id,
  volume: 0.45,
  userPicked: false,
  enable: () => {
    localStorage.setItem(KEY, 'on');
    set({ enabled: true });
  },
  disable: () => {
    localStorage.setItem(KEY, 'off');
    set({ enabled: false });
  },
  toggle: () => (get().enabled ? get().disable() : get().enable()),
  setTrack: (trackId, byUser = false) => set({ trackId, ...(byUser ? { userPicked: true } : {}) }),
  setVolume: (volume) => set({ volume }),
  syncRoute: (path) => {
    if (get().userPicked) return;
    const base = `/${path.split('/')[1] ?? ''}`;
    const next = ROUTE_TRACK[base === '/' ? '/' : base];
    if (next && next !== get().trackId) set({ trackId: next });
  },
}));
