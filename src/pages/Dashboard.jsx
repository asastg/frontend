import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { ROL_NOMBRE, fmtFecha, esVencida, puede } from '../utils/datos'

export default function Dashboard() {
  const { db, sesion } = useStore();
  const nav = useNavigate();
  const u = sesion;
  const tareas = db.tareas.map(t => ({ ...t, opp: db.oportunidades.find(o => o.id === t.oppId) }));
  const atrasadas = tareas.filter(t => t.estado === 'Pendiente' && esVencida(t.fechaLimite));
  const proximas = tareas.filter(t => t.estado === 'Pendiente').sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite)).slice(0, 5);
  const ultOpps = [...db.oportunidades].sort((a, b) => b.id - a.id).slice(0, 5);
  const sinPP = db.oportunidades.filter(o => o.estado !== 'Ganada' && o.estado !== 'Perdida' && !o.proximaAccion);

  return (
    <>
      <h1 style={{ marginBottom: 2 }}>{u.nombre}</h1>
      <p className="small muted" style={{ marginTop: 0 }}>{ROL_NOMBRE[u.rol]}</p>

      {atrasadas.length > 0 && (
        <div className="alerta a-rojo">
          <span>⏱</span>
          <div><b>{atrasadas.length} tarea(s) atrasada(s).</b> Revísalas antes de los contactos del día.<br />
            <Link className="btn mini alerta-btn" to="/tareas">Ir a Tareas →</Link>
          </div>
        </div>
      )}
      {sinPP.length > 0 && (
        <div className="alerta a-ambar">
          <span>!</span>
          <div><b>Oportunidad(es) abiertas sin próxima acción:</b><br />
            {sinPP.map(o => {
              const e = db.empresas.find(x => x.id === o.empresaId);
              return <span key={o.id}><Link className="accion-link" to={`/oportunidad/${o.id}`}>{o.ref}</Link> — {e?.nombre}<br /></span>;
            })}
            Toda oportunidad abierta necesita una próxima acción con fecha.
          </div>
        </div>
      )}

      {puede(u, 'registrar') && (
        <div className="card">
          <div className="titulo-bloque"><h2>Acciones rápidas</h2></div>
          <div className="acciones-hero">
            <button className="btn secundario" onClick={() => nav('/empresas?nuevo=1')}>+ Empresa</button>
            <button className="btn secundario" onClick={() => nav('/oportunidades?nuevo=1')}>+ Oportunidad</button>
            <button className="btn secundario" onClick={() => nav('/tareas?nuevo=1')}>+ Tarea</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="titulo-bloque"><h2>Próximas tareas</h2><Link className="btn link-a" to="/tareas">Ver todas →</Link></div>
        {proximas.length === 0 ? <div className="empty">No hay tareas pendientes.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th scope="col">Tarea</th><th scope="col" className="ocultar-movil">Op.</th><th scope="col">Responsable</th><th scope="col">Vence</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              {proximas.map(x => {
                const venc = esVencida(x.fechaLimite);
                const cls = x.estado === 'Completada' ? <span className="b b-verde">Completada</span> : (venc ? <span className="b b-rojo">Atrasada</span> : <span className="b b-gris">Pendiente</span>);
                return (
                  <tr key={x.id}>
                    <td>{x.actividad}</td>
                    <td className="ocultar-movil"><Link className="accion-link" to={`/oportunidad/${x.oppId}`}>{x.opp?.ref || '—'}</Link></td>
                    <td>{x.responsable}</td>
                    <td><span style={venc ? { color: 'var(--red)', fontWeight: 700 } : undefined}>{fmtFecha(x.fechaLimite)}</span></td>
                    <td>{cls}</td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Últimas oportunidades</h2><Link className="btn link-a" to="/oportunidades">Ver todas →</Link></div>
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">Referencia</th><th scope="col">Cliente</th><th scope="col">Estado</th><th scope="col" className="ocultar-movil">Responsable</th></tr></thead>
          <tbody>
            {ultOpps.map(o => {
              const e = db.empresas.find(x => x.id === o.empresaId);
              const map = { 'Nueva': 'b-azul', 'En cotización': 'b-violeta', 'En seguimiento': 'b-ambar', 'Ganada': 'b-verde', 'Perdida': 'b-rojo' };
              return <tr key={o.id}><td><Link className="accion-link" to={`/oportunidad/${o.id}`}>{o.ref}</Link></td><td>{e?.nombre}</td><td><span className={`b ${map[o.estado] || 'b-gris'}`}>{o.estado}</span></td><td className="ocultar-movil">{o.responsable}</td></tr>;
            })}
          </tbody>
        </table></div>
      </div>
    </>
  );
}
