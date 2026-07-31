import { create } from 'zustand';

export type ClipName = 'walk' | 'run' | 'excited' | 'hit';

type State = {
  clip: ClipName;
  oneShotToken: number;
  loaded: boolean;
  setClip: (c: ClipName) => void;
  cheer: () => void;
  flinch: () => void;
  setLoaded: (v: boolean) => void;
};

export const useCharacter = create<State>((set) => ({
  clip: 'walk',
  oneShotToken: 0,
  loaded: false,
  setClip: (clip) => set({ clip }),
  cheer: () => set((s) => ({ clip: 'excited', oneShotToken: s.oneShotToken + 1 })),
  flinch: () => set((s) => ({ clip: 'hit', oneShotToken: s.oneShotToken + 1 })),
  setLoaded: (loaded) => set({ loaded }),
}));
