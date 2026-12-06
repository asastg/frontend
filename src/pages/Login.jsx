import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { ROL_NOMBRE } from '../utils/datos'

export default function Login() {
  const { db, setSesion, reset } = useStore();
  const [userId, setUserId] = useState(String(db.usuarios[0]?.id || 1));
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});
  const nav = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    const u = db.usuarios.find(x => x.id === Number(userId));
    const f = {};
    if (!userId || !u) f.user = true;
    if (pass.trim() === '') f.pass = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    setErr('');
    setSesion({ id: u.id, nombre: u.nombre, rol: u.rol });
    nav('/dashboard');
  };

  const onReset = () => {
    if (confirm('Se borrarán los registros actuales y se volverá al estado inicial. ¿Continuar?')) {
      reset();
      setPass(''); setErr(''); setFaltantes({});
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-brand">
        <div className="brand">
          <img className="logo" src="/assets/logo-espiral.png" alt="PROASTEC" width="188" height="122" />
          <div>PROASTEC<small className="tiny" style={{ display: 'block' }}>Gestión comercial</small></div>
        </div>
        <h1 className="login-titulo">Toda tu gestión comercial,<br />clara y en un solo lugar.</h1>
        <ul className="login-lista">
          <li><span className="punto"></span>Clientes y contactos con datos habilitados</li>
          <li><span className="punto"></span>Oportunidades, cotizaciones por versión y cierres</li>
          <li><span className="punto"></span>Tareas con avisos de vencimiento</li>
        </ul>
      </div>
      <div className="login-panel">
        <form className="login-card" onSubmit={submit} id="login-card" noValidate>
          <img className="login-logo" src="/assets/logo-completo.png" alt="PROASTEC" width="924" height="122" />
          <h2 className="login-h">Ingresar</h2>
          <p className="muted small" style={{ margin: '0 0 14px' }}>Inicia sesión con tu cuenta asignada. Los permisos dependen de tu rol.</p>
          <div className="field">
            <label htmlFor="l-user">Usuario <span className="req">*</span></label>
            <select id="l-user" className={faltantes.user ? 'campo-invalido' : ''} value={userId} onChange={e => { setUserId(e.target.value); setFaltantes(f => ({ ...f, user: false })); }}>
              {db.usuarios.map(u => <option key={u.id} value={u.id}>{u.nombre} - {ROL_NOMBRE[u.rol]}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="l-pass">Contraseña <span className="req">*</span></label>
            <input type="password" id="l-pass" className={faltantes.pass ? 'campo-invalido' : ''} placeholder="Escribe tu contraseña" autoComplete="off" value={pass} onChange={e => { setPass(e.target.value); setFaltantes(f => ({ ...f, pass: false })); }} />
            <div className="ayuda">Escribe la contraseña de tu cuenta.</div>
          </div>
          <div className={"error-forma" + (err ? ' show' : '')} aria-live="polite">{err}</div>
          <button className="btn" type="submit">Entrar</button>
          <div className="login-pie"><button className="link-a btn" type="button" onClick={onReset}>Restablecer datos</button></div>
        </form>
      </div>
    </div>
  );
}
