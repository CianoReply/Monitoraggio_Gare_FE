import { createContext, useContext } from 'react';

export type ShowToast = (message: string) => void;

export const ToastContext = createContext<ShowToast>(() => {});

/** Mostra un Toast in basso al centro, chiuso automaticamente dopo 2,6 s. */
export function useToast(): ShowToast {
  return useContext(ToastContext);
}

export const TOAST_DURATION_MS = 2600;
