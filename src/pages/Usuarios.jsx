import { useState } from 'react'
import { useStore } from '../store'
import { ROLES, ROL_NOMBRE, puede, nuevaId } from '../utils/datos'

const PERM_LABEL = { registrar: 'Registrar', cotizar: 'Cotizar', configurar: 'Configurar', eliminar: 'Eliminar' };

export default function Usuarios() {
  const { db, update, sesion, notify } = useStore();
  const [open, setOpen] = useState(false);
  const [nombre, setNombre] = useState('');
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

  const cambiarRol = (id, nuevoRol) => {
    update(d => { const u = d.usuarios.find(x => x.id === id); if (u) u.rol = nuevoRol; });
    const u = db.usuarios.find(x => x.id === id);
    notify(`Rol de ${u?.nombre || 'usuario'} actualizado.`);
  };
  const eliminar = (id) => {
    const u = db.usuarios.find(x => x.id === id);
    if (!u) return;
    if (sesion.id === u.id) { alert('No puedes eliminar tu propia sesión activa.'); return; }
    if (!confirm(`El usuario "${u.nombre}" ya no aparecerá en la lista de cuentas. Esta acción no se puede deshacer.`)) return;
    update(d => { d.usuarios = d.usuarios.filter(x => x.id !== id); });
    notify('Usuario eliminado.');
  };
  const guardar = (e) => {
    e.preventDefault();
    const n = nombre.trim();
    if (n.length < 3) { setFaltantes({ nombre: true }); setErr('Completa los campos obligatorios para continuar.'); return; }
    update(d => { d.usuarios.push({ id: nuevaId(d.usuarios), nombre: n, rol: rolNuevo }); });
    setNombre(''); setRolNuevo('asistente'); setErr(''); setFaltantes({}); setOpen(false);
    notify('Usuario creado.');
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
              const esYo = sesion.id === u.id;
              return (
                <tr key={u.id}>
                  <td><b>{u.nombre}</b>{esYo ? <span className="tiny muted"> (tu sesión)</span> : ''}</td>
                  <td>
                    <label className="sr-only" htmlFor={`rol-${u.id}`}>Rol de {u.nombre}</label>
                    <select id={`rol-${u.id}`} value={u.rol} onChange={e => cambiarRol(u.id, e.target.value)}>
                      {Object.keys(ROL_NOMBRE).map(r => <option key={r} value={r}>{ROL_NOMBRE[r]}</option>)}
                    </select>
                    <div>{(ROLES[u.rol]?.permisos || []).map(p => <span key={p} className="b b-azul" style={{ marginRight: 4 }}>{PERM_LABEL[p] || p}</span>)}</div>
                  </td>
                  <td><button className="btn peligro mini" onClick={() => eliminar(u.id)} disabled={esYo} title={esYo ? 'No puedes eliminar tu propia sesión activa.' : undefined}>Eliminar</button></td>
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
              <div className="field d"><label>Rol (define los permisos)</label>
                <select value={rolNuevo} onChange={e => setRolNuevo(e.target.value)}>
                  {Object.keys(ROL_NOMBRE).map(r => <option key={r} value={r}>{ROL_NOMBRE[r]}</option>)}
                </select>
                <div className="ayuda">Los permisos de la lista cambian automáticamente al cambiar el rol.</div>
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
