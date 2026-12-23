import { create } from 'zustand';

export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface ToastEntry {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
}

interface ToastState {
  items: ToastEntry[];
  push: (entry: Omit<ToastEntry, 'id'>) => string;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (entry) => {
    const id = `${String(Date.now())}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({ items: [...state.items, { ...entry, id }] }));
    return id;
  },
  dismiss: (id) => {
    set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
  },
}));

export function showToast(entry: Omit<ToastEntry, 'id'>): string {
  return useToastStore.getState().push(entry);
}
