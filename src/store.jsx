/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { load, save, seed } from './utils/datos';

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [db, setDb] = useState(() => load());
  const [toast, setToast] = useState(null); // {msg, type}

  useEffect(() => { save(db); }, [db]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (fn) => setDb(prev => {
    const next = structuredClone(prev);
    fn(next);
    return next;
  });

  const reset = () => { localStorage.removeItem('proastec_h2_v1'); setDb(seed()); };

  const sesion = db.sesion;
  const setSesion = (s) => setDb(prev => ({ ...prev, sesion: s }));
  const logout = () => setSesion(null);
  const notify = useCallback((msg, type = 'ok') => setToast({ msg, type, id: Date.now() }), []);

  return <StoreCtx.Provider value={{ db, setDb, update, reset, sesion, setSesion, logout, toast, notify }}>{children}</StoreCtx.Provider>;
}

export function useStore() { return useContext(StoreCtx); }
