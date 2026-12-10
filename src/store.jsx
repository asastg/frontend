/* eslint-disable react-refresh/only-export-components, react-hooks/set-state-in-effect */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  empresasService,
  contactosService,
  comunicacionesService,
  oportunidadesService,
  cotizacionesService,
  tareasService,
  usuariosService,
  seedService,
} from './services/api';

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [db, setDb] = useState({
    empresas: [],
    contactos: [],
    comunicaciones: [],
    oportunidades: [],
    cotizaciones: [],
    tareas: [],
    usuarios: [],
    sesion: JSON.parse(localStorage.getItem('proastec_sesion') || 'null'),
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null); // {msg, type}

  const notify = useCallback((msg, type = 'ok') => setToast({ msg, type, id: Date.now() }), []);

  const refreshDb = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        empresasService.getAll(),
        contactosService.getAll(),
        comunicacionesService.getAll(),
        oportunidadesService.getAll(),
        cotizacionesService.getAll(),
        tareasService.getAll(),
        usuariosService.getAll(),
      ]);
      const getData = (idx, fallback = []) => (results[idx].status === 'fulfilled' ? results[idx].value : fallback);

      setDb(prev => ({
        ...prev,
        empresas: getData(0),
        contactos: getData(1),
        comunicaciones: getData(2),
        oportunidades: getData(3),
        cotizaciones: getData(4),
        tareas: getData(5),
        usuarios: getData(6),
      }));
    } catch (err) {
      console.error('Error cargando datos del backend:', err);
      notify('Error al conectar con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    refreshDb();
  }, [refreshDb, db.sesion]);

  useEffect(() => {
    if (db.sesion) {
      localStorage.setItem('proastec_sesion', JSON.stringify(db.sesion));
    } else {
      localStorage.removeItem('proastec_sesion');
    }
  }, [db.sesion]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const setSesion = (s) => setDb(prev => ({ ...prev, sesion: s }));
  const logout = () => setSesion(null);

  const reset = async () => {
    try {
      await seedService.seed();
      await refreshDb();
      notify('Base de datos reiniciada con éxito');
    } catch (err) {
      console.error(err);
      notify('La base ya tiene datos o falló el reinicio', 'error');
    }
  };

  return (
    <StoreCtx.Provider
      value={{
        db,
        setDb,
        refreshDb,
        reset,
        sesion: db.sesion,
        setSesion,
        logout,
        toast,
        notify,
        loading,
      }}
    >
      {children}
    </StoreCtx.Provider>
  );
}

export function useStore() {
  return useContext(StoreCtx);
}
