import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useStore } from '../../store'
import { ROL_NOMBRE, iniciales, puede } from '../../utils/datos'

const Icon = ({ n }) => {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    inicio: <><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V21h14V9.8"/></>,
    empresas: <><path d="M3 21h18"/><path d="M6 21V7l6-3 6 3v14"/><path d="M9 10h2m2 0h2M9 14h2m2 0h2M9 18h6"/></>,
    oportunidades: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/></>,
    tareas: <><path d="M9 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3"/><rect x="9" y="2.5" width="6" height="3" rx="1"/><path d="m9 12 2 2 4-5"/></>,
    usuarios: <><path d="M16 21v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="9" cy="7" r="3.2"/><path d="M22 21v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    mas: <><path d="M12 5v14M5 12h14"/></>,
  };
  return <svg {...common}>{paths[n]}</svg>;
};

export default function AppLayout() {
  const { sesion, logout, reset, toast } = useStore();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const u = sesion;
  const item = (to, icon, label) => (
    <NavLink to={to} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')} onClick={() => setOpen(false)}>
      {icon}<span>{label}</span>
    </NavLink>
  );

  const onReset = () => {
    if (confirm('Se borrarán los registros actuales y se volverá al estado inicial. ¿Continuar?')) {
      reset();
      nav('/login');
    }
  };
  const onLogout = () => { logout(); nav('/login'); };

  return (
    <div className="app">
      <aside className={"sidebar" + (open ? ' open' : '')} id="sidebar" aria-label="Menú principal">
        <div className="brand">
          <img className="logo" src="/assets/logo-espiral.png" alt="PROASTEC" width="188" height="122" />
          <div>Proastec<small className="tiny brand-sub" style={{ display: 'block' }}>Gestión comercial</small></div>
        </div>
        {item('/dashboard', <Icon n="inicio" />, 'Inicio')}
        {item('/empresas', <Icon n="empresas" />, 'Clientes potenciales')}
        {item('/oportunidades', <Icon n="oportunidades" />, 'Oportunidades')}
        {item('/tareas', <Icon n="tareas" />, 'Tareas')}
        {puede(u, 'configurar') && item('/usuarios', <Icon n="usuarios" />, 'Usuarios y permisos')}
        <div className="espacio"></div>
        <div className="pie-seccion">
          <div className="brand-sub tiny">PROASTEC · v1.0</div>
          <button className="link-reset" onClick={onReset}>Restablecer datos</button>
        </div>
      </aside>
      <div className="contenido">
        <header className="topbar">
          <button className="hamburguesa" aria-label="Abrir menú" onClick={() => setOpen(v => !v)}>☰</button>
          <div className="crecer"></div>
          <div className="perfil" title={ROL_NOMBRE[u.rol]}>{iniciales(u.nombre)}</div>
          <span className="small nombre-usuario">{u.nombre} · {ROL_NOMBRE[u.rol]}</span>
          <button className="btn secundario mini" onClick={onLogout}>Cerrar sesión</button>
        </header>
        <main id="view"><Outlet /></main>
        <footer className="page-foot">PROASTEC LTDA · Gestión comercial</footer>
      </div>
      {toast && <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">{toast.msg}</div>}
    </div>
  );
}
