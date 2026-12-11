import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useUiStore = create(
  persist(
    (set) => ({
      mode: 'light',
      toast: { open: false, message: '', severity: 'info' },
      toggleMode: () => set((s) => ({ mode: s.mode === 'dark' ? 'light' : 'dark' })),
      notify: (message, severity = 'info') => set({ toast: { open: true, message, severity } }),
      closeToast: () => set((s) => ({ toast: { ...s.toast, open: false } })),
    }),
    { name: 'npi-page-builder-ui', partialize: (s) => ({ mode: s.mode }) }
  )
);
