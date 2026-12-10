import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { usuariosService } from '../services/api'

export default function Login() {
  const { setSesion } = useStore();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [faltantes, setFaltantes] = useState({});
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    const f = {};
    if (!email.trim()) f.email = true;
    if (!pass.trim()) f.pass = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios.'); return; }
    
    setErr('');
    setLoading(true);
    try {
      const user = await usuariosService.login(email.trim(), pass);
      setSesion({ token: user.token, id: user.id || user._id, nombre: user.nombre, email: user.email, rol: user.rol });
      nav('/dashboard');
    } catch (error) {
      console.error(error);
      setErr(error.response?.data?.error || 'Credenciales inválidas o error de conexión.');
    } finally {
      setLoading(false);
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
          <p className="muted small" style={{ margin: '0 0 14px' }}>Inicia sesión con tu correo y contraseña asignada (por defecto contraseña <b>123</b> para los usuarios de prueba).</p>
          <div className="field">
            <label htmlFor="l-email">Correo electrónico <span className="req">*</span></label>
            <input type="email" id="l-email" className={faltantes.email ? 'campo-invalido' : ''} placeholder="p. ej. carlos@proastec.co" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setFaltantes(f => ({ ...f, email: false })); }} />
          </div>
          <div className="field">
            <label htmlFor="l-pass">Contraseña <span className="req">*</span></label>
            <input type="password" id="l-pass" className={faltantes.pass ? 'campo-invalido' : ''} placeholder="Escribe tu contraseña" autoComplete="current-password" value={pass} onChange={e => { setPass(e.target.value); setFaltantes(f => ({ ...f, pass: false })); }} />
            <div className="ayuda">Contraseña de prueba por defecto: <b>123</b></div>
          </div>
          <div className={"error-forma" + (err ? ' show' : '')} aria-live="polite">{err}</div>
          <button className="btn" type="submit" disabled={loading}>{loading ? 'Ingresando...' : 'Entrar'}</button>
        </form>
      </div>
    </div>
  );
}
