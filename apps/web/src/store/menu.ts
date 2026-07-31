import { create } from 'zustand';

type State = {
  open: boolean;
  door: number;
  toggle: () => void;
  close: () => void;
  setDoor: (i: number) => void;
};

export const useMenu = create<State>((set, get) => ({
  open: false,
  door: -1,
  toggle: () => set({ open: !get().open }),
  close: () => set({ open: false }),
  setDoor: (door) => set((s) => (s.door === door ? s : { door })),
}));
