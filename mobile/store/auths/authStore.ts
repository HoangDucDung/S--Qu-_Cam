import { create } from 'zustand';
import { UserProfile } from '@/types/auths/UserProfile';

interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  setAuth: (isAuthenticated: boolean, user?: UserProfile) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,
  setAuth: (isAuthenticated, user) => set({ isAuthenticated, user: user ?? null }),
  logout: () => set({ isAuthenticated: false, user: null }),
}));
