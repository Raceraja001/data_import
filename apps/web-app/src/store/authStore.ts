import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Organization } from '@/types';

interface AuthState {
  // State
  isAuthenticated: boolean;
  user: User | null;
  organization: Organization | null;
  token: string | null;
  refreshToken: string | null;
  
  // Actions
  login: (user: User, organization: Organization, token: string, refreshToken: string) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
  updateOrganization: (organization: Partial<Organization>) => void;
  setToken: (token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      isAuthenticated: false,
      user: null,
      organization: null,
      token: null,
      refreshToken: null,
      
      // Actions
      login: (user, organization, token, refreshToken) => {
        set({
          isAuthenticated: true,
          user,
          organization,
          token,
          refreshToken,
        });
      },
      
      logout: () => {
        set({
          isAuthenticated: false,
          user: null,
          organization: null,
          token: null,
          refreshToken: null,
        });
      },
      
      updateUser: (userUpdate) => {
        const currentUser = get().user;
        if (currentUser) {
          set({
            user: { ...currentUser, ...userUpdate },
          });
        }
      },
      
      updateOrganization: (organizationUpdate) => {
        const currentOrganization = get().organization;
        if (currentOrganization) {
          set({
            organization: { ...currentOrganization, ...organizationUpdate },
          });
        }
      },
      
      setToken: (token) => {
        set({ token });
      },
      
      clearAuth: () => {
        set({
          isAuthenticated: false,
          user: null,
          organization: null,
          token: null,
          refreshToken: null,
        });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        organization: state.organization,
        token: state.token,
        refreshToken: state.refreshToken,
      }),
    }
  )
);