import { useState } from 'react'
import { useStore } from '../store'
import { ROLES, ROL_NOMBRE, puede } from '../utils/datos'
import { usuariosService } from '../services/api'

const PERM_LABEL = { registrar: 'Registrar', cotizar: 'Cotizar', configurar: 'Configurar', eliminar: 'Eliminar' };

export default function Usuarios() {
  const { db, refreshDb, sesion, notify } = useStore();
  const [open, setOpen] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [rolNuevo, setRolNuevo] = useState('asistente');
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});

  if (!puede(sesion, 'configurar')) {
    return (
      <div className="card" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center', padding: '32px 26px' }}>
        <div className="icono-circulo">🔒</div>
        <h2>Acceso restringido</h2>
        <p className="small muted">Tu rol ({ROL_NOMBRE[sesion?.rol] || sesion?.rol}) no tiene permiso de configuración. Solo la gerencia y el Administrador técnico gestionan usuarios.</p>
        <a className="btn secundario" style={{ marginTop: 10 }} href="#/dashboard">Volver al inicio</a>
      </div>
    );
  }

  const cambiarRol = async (id, nuevoRol) => {
    try {
      await usuariosService.update(id, { rol: nuevoRol });
      await refreshDb();
      const u = db.usuarios.find(x => x._id === id || x.id === id);
      notify(`Rol de ${u?.nombre || 'usuario'} actualizado.`);
    } catch (error) {
      console.error(error);
      notify(error.response?.data?.error || 'Error al actualizar rol', 'error');
    }
  };

  const eliminar = async (id) => {
    const u = db.usuarios.find(x => x._id === id || x.id === id);
    if (!u) return;
    const userId = u._id || u.id;
    if (sesion.id === userId || sesion.id === u._id) { alert('No puedes eliminar tu propia sesión activa.'); return; }
    if (!confirm(`El usuario "${u.nombre}" ya no aparecerá en la lista de cuentas. Esta acción no se puede deshacer.`)) return;
    try {
      await usuariosService.remove(userId);
      await refreshDb();
      notify('Usuario eliminado.');
    } catch (error) {
      console.error(error);
      notify(error.response?.data?.error || 'Error al eliminar usuario', 'error');
    }
  };

  const guardar = async (e) => {
    e.preventDefault();
    const n = nombre.trim();
    const em = email.trim();
    const f = {};
    if (n.length < 3) f.nombre = true;
    if (!em || !em.includes('@')) f.email = true;
    if (Object.keys(f).length) {
      setFaltantes(f);
      setErr('Completa nombre válido y correo electrónico válido.');
      return;
    }
    try {
      await usuariosService.create({ nombre: n, email: em, rol: rolNuevo });
      await refreshDb();
      setNombre(''); setEmail(''); setRolNuevo('asistente'); setErr(''); setFaltantes({}); setOpen(false);
      notify('Usuario creado exitosamente.');
    } catch (error) {
      console.error(error);
      setErr(error.response?.data?.error || 'Error al crear usuario.');
    }
  };

  return (
    <>
      <h1>Usuarios y permisos</h1>
      <p className="small muted">Asigna roles y permisos por usuario. El rol de consulta es solo de lectura; eliminar una cuenta es definitivo.</p>
      <div className="card">
        <div className="titulo-bloque"><h2>Cuentas</h2><button className="btn secundario mini" onClick={() => { setErr(''); setFaltantes({}); setOpen(true); }}>+ Nuevo usuario</button></div>
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">Usuario</th><th scope="col">Rol y permisos derivados</th><th scope="col">Acción</th></tr></thead>
          <tbody>
            {db.usuarios.map(u => {
              const uId = u._id || u.id;
              const esYo = sesion.id === uId;
              return (
                <tr key={uId}>
                  <td><b>{u.nombre}</b><div className="tiny muted">{u.email}</div>{esYo ? <span className="tiny muted"> (tu sesión)</span> : ''}</td>
                  <td>
                    <label className="sr-only" htmlFor={`rol-${uId}`}>Rol de {u.nombre}</label>
                    <select id={`rol-${uId}`} value={u.rol} onChange={e => cambiarRol(uId, e.target.value)}>
                      {Object.keys(ROL_NOMBRE).map(r => <option key={r} value={r}>{ROL_NOMBRE[r]}</option>)}
                    </select>
                    <div>{(ROLES[u.rol]?.permisos || []).map(p => <span key={p} className="b b-azul" style={{ marginRight: 4 }}>{PERM_LABEL[p] || p}</span>)}</div>
                  </td>
                  <td><button className="btn peligro mini" onClick={() => eliminar(uId)} disabled={esYo} title={esYo ? 'No puedes eliminar tu propia sesión activa.' : undefined}>Eliminar</button></td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
        <p className="tiny muted" style={{ marginTop: 10 }}>Al cambiar el rol, los permisos se recalculan de inmediato.</p>
      </div>

      {open && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Nuevo usuario</h2><button className="m-x" onClick={() => { setOpen(false); setErr(''); setFaltantes({}); }}>✕</button></div>
          <form onSubmit={guardar}>
            <div className="form-grid">
              <div className="field d"><label>Nombre <span className="req">*</span></label><input className={faltantes.nombre ? 'campo-invalido' : ''} value={nombre} onChange={e => { setNombre(e.target.value); setFaltantes(f=>({...f,nombre:false})); }} placeholder="Nombre completo" /></div>
              <div className="field d"><label>Correo electrónico <span className="req">*</span></label><input type="email" className={faltantes.email ? 'campo-invalido' : ''} value={email} onChange={e => { setEmail(e.target.value); setFaltantes(f=>({...f,email:false})); }} placeholder="usuario@proastec.co" /></div>
              <div className="field d"><label>Rol (define los permisos)</label>
                <select value={rolNuevo} onChange={e => setRolNuevo(e.target.value)}>
                  {Object.keys(ROL_NOMBRE).map(r => <option key={r} value={r}>{ROL_NOMBRE[r]}</option>)}
                </select>
                <div className="ayuda">Se asignará la contraseña por defecto del sistema al crear el usuario.</div>
              </div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => { setOpen(false); setErr(''); setFaltantes({}); }}>Cancelar</button><button className="btn" type="submit">Crear usuario</button></div>
          </form>
        </div></div>
      )}
    </>
  );
}
