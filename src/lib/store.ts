import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  phone_number: string;
  name?: string;
  avatar_url?: string;
  status?: string;
}

interface AppState {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  activeContact: User | null;
  setActiveContact: (user: User | null) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      currentUser: null,
      setCurrentUser: (user) => set({ currentUser: user }),
      activeContact: null,
      setActiveContact: (user) => set({ activeContact: user }),
    }),
    {
      name: 'whatsapp-storage',
    }
  )
);
