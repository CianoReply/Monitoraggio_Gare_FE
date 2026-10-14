import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck } from '../icons';
import styles from './Toast.module.css';
import { TOAST_DURATION_MS, ToastContext } from './toastContext';

/** Messaggio di conferma (role="status"). La `key` riavvia l'animazione a ogni nuovo messaggio. */
export function Toast({ message }: { message: string }) {
  return (
    <div className={styles.toast} role="status">
      <IconCheck />
      {message}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const show = useCallback((message: string) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), message });
    timer.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* In un portale su body: resta annunciato anche quando il pannello di dettaglio rende inerte #root */}
      {toast && createPortal(<Toast key={toast.id} message={toast.message} />, document.body)}
    </ToastContext.Provider>
  );
}
