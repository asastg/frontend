import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { puede, nuevaId, hoyISO, fmtFecha, esVencida } from '../utils/datos'

export default function Tareas() {
  const { db, update, sesion, notify } = useStore();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(sp.get('nuevo') === '1');
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});
  const [form, setForm] = useState({ oppId: '', actividad: '', responsable: sesion?.nombre || '', fecha: hoyISO() });
  const [resaltado, setResaltado] = useState(null);
  const rowRefs = useRef({});

  useEffect(() => {
    if (!resaltado) return;
    const el = rowRefs.current[resaltado];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t = setTimeout(() => setResaltado(null), 2600);
    return () => clearTimeout(t);
  }, [resaltado]);

  const tareas = db.tareas;
  const pend = useMemo(() => tareas.filter(x => x.estado === 'Pendiente'), [tareas]);
  const atrasadas = useMemo(() => pend.filter(x => esVencida(x.fechaLimite)), [pend]);
  const vigentes = useMemo(() => pend.filter(x => !esVencida(x.fechaLimite)).sort((a,b)=>a.fechaLimite.localeCompare(b.fechaLimite)), [pend]);
  const comp = useMemo(() => tareas.filter(x => x.estado === 'Completada').sort((a, b) => (b.fechaReal || '').localeCompare(a.fechaReal || '')), [tareas]);
  const refOpp = (oppId) => db.oportunidades.find(o => o.id === oppId)?.ref || '—';

  const completar = (id) => {
    update(d => {
      const t = d.tareas.find(x => x.id === id);
      if (!t || t.estado !== 'Pendiente') return;
      t.estado = 'Completada'; t.fechaReal = hoyISO();
      const o = d.oportunidades.find(x => x.id === t.oppId);
      if (o) o.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: `Tarea completada: "${t.actividad}" (fecha real ${t.fechaReal}${t.fechaReal < t.fechaLimite ? ', antes del vencimiento.' : t.fechaReal === t.fechaLimite ? ', en el límite.' : ', tarde)'}).` });
    });
  };

  const guardar = (e) => {
    e.preventDefault();
    const act = form.actividad.trim();
    const oppId = form.oppId ? Number(form.oppId) : null;
    const f = {};
    if (!oppId) f.oppId = true;
    if (act.length < 5) f.actividad = true;
    if (!form.fecha) f.fecha = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    const dup = db.tareas.find(x => x.oppId === oppId && x.estado === 'Pendiente' && x.actividad === act);
    if (dup) { setErr('Ya existe una tarea pendiente idéntica para esta oportunidad; no se duplica.'); return; }
    const nid = nuevaId(db.tareas);
    update(d => {
      d.tareas.push({ id: nid, oppId, actividad: act, responsable: form.responsable, fechaLimite: form.fecha, estado: 'Pendiente', fechaReal: null });
      const o = d.oportunidades.find(x => x.id === oppId);
      if (o) o.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: `Tarea programada: "${act}" (vence ${form.fecha}).` });
    });
    setOpen(false); setErr(''); setForm({ oppId: '', actividad: '', responsable: sesion?.nombre || '', fecha: hoyISO() });
    if (sp.get('nuevo')) setSp({});
    setResaltado(nid);
    notify('Tarea programada. Ya aparece en la lista de pendientes.');
  };

  const close = () => { setOpen(false); setErr(''); setFaltantes({}); if (sp.get('nuevo')) setSp({}); };

  const filaPend = (x, esAtrasada) => (
    <tr key={x.id} ref={el => { rowRefs.current[x.id] = el; }} className={resaltado === x.id ? 'fila-nueva' : ''}>
      <td>{x.actividad}</td>
      <td className="ocultar-movil"><Link className="accion-link" to={`/oportunidad/${x.oppId}`}>{refOpp(x.oppId)}</Link></td>
      <td>{x.responsable}</td>
      <td>{esAtrasada ? <span style={{ color: 'var(--red)', fontWeight: 700 }}>{fmtFecha(x.fechaLimite)}</span> : fmtFecha(x.fechaLimite)}</td>
      <td>{esAtrasada ? <span className="b b-rojo">Atrasada</span> : <span className="b b-gris">Pendiente</span>}</td>
      <td>{puede(sesion, 'registrar') && <button className="btn mini" onClick={() => completar(x.id)}>Marcar completada</button>}</td>
    </tr>
  );

  return (
    <>
      <h1>Tareas y avisos</h1>
      <p className="small muted">Programa tareas y recibe avisos de vencimiento; las vencidas se marcan en rojo.</p>
      {atrasadas.length > 0 && <div className="alerta a-rojo"><span>⏱</span><div><b>{atrasadas.length} tarea(s) vencida(s) pendiente(s).</b> Revísalas hoy mismo para no perder el hilo con tus clientes.</div></div>}

      <div className="card">
        <div className="titulo-bloque"><h2>Atrasadas</h2><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="small muted">{atrasadas.length}</span>{puede(sesion,'registrar') && <button className="btn secundario mini" onClick={() => { setErr(''); setOpen(true); }}>+ Programar tarea</button>}</div></div>
        {atrasadas.length === 0 ? <div className="empty">Sin atrasos.</div> : (
          <div className="table-wrap"><table><thead><tr><th scope="col">Actividad</th><th scope="col" className="ocultar-movil">Op.</th><th scope="col">Responsable</th><th scope="col">Venció</th><th scope="col">Estado</th><th scope="col"></th></tr></thead><tbody>{atrasadas.map(x => filaPend(x, true))}</tbody></table></div>
        )}
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Próximas (vigentes)</h2><span className="small muted">{vigentes.length}</span></div>
        {vigentes.length === 0 ? <div className="empty">Nada por ahora.</div> : (
          <div className="table-wrap"><table><thead><tr><th scope="col">Actividad</th><th scope="col" className="ocultar-movil">Op.</th><th scope="col">Responsable</th><th scope="col">Vence</th><th scope="col">Estado</th><th scope="col"></th></tr></thead><tbody>{vigentes.map(x => filaPend(x, false))}</tbody></table></div>
        )}
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Completadas recientes</h2><span className="small muted">{comp.length}</span></div>
        {comp.length === 0 ? <div className="empty">Sin tareas completadas.</div> : (
          <div className="table-wrap"><table><thead><tr><th scope="col">Actividad</th><th scope="col" className="ocultar-movil">Op.</th><th scope="col">Responsable</th><th scope="col">Fecha real</th><th scope="col">Resultado</th></tr></thead>
            <tbody>{comp.map(x => <tr key={x.id}><td>{x.actividad}</td><td className="ocultar-movil"><Link to={`/oportunidad/${x.oppId}`}>{refOpp(x.oppId)}</Link></td><td>{x.responsable}</td><td>{fmtFecha(x.fechaReal || '')}</td><td><span className={`b ${x.fechaReal <= x.fechaLimite ? 'b-verde' : 'b-ambar'}`}>{x.fechaReal <= x.fechaLimite ? 'A tiempo' : 'A destiempo'}</span></td></tr>)}</tbody>
          </table></div>
        )}
      </div>

      {open && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Programar tarea</h2><button className="m-x" onClick={close}>✕</button></div>
          <form onSubmit={guardar}>
            <div className="form-grid">
              <div className="field d"><label>Oportunidad <span className="req">*</span></label><select className={faltantes.oppId ? 'campo-invalido' : ''} value={form.oppId} onChange={e => { setForm({ ...form, oppId: e.target.value }); setFaltantes(f=>({...f,oppId:false})); }}><option value="">Seleccione...</option>{db.oportunidades.filter(o => o.estado !== 'Ganada' && o.estado !== 'Perdida').map(o => { const emp = db.empresas.find(e => e.id === o.empresaId); return <option key={o.id} value={o.id}>{o.ref} — {emp?.nombre || ''}</option>; })}</select></div>
              <div className="field d"><label>Actividad <span className="req">*</span></label><input className={faltantes.actividad ? 'campo-invalido' : ''} value={form.actividad} onChange={e => { setForm({ ...form, actividad: e.target.value }); setFaltantes(f=>({...f,actividad:false})); }} placeholder="p. ej. Llamar para respuesta a cotización" /></div>
              <div className="field"><label>Responsable <span className="req">*</span></label><select value={form.responsable} onChange={e => setForm({ ...form, responsable: e.target.value })}>{db.usuarios.map(u => <option key={u.id} value={u.nombre}>{u.nombre}</option>)}</select></div>
              <div className="field"><label>Fecha límite <span className="req">*</span></label><input type="date" className={faltantes.fecha ? 'campo-invalido' : ''} value={form.fecha} onChange={e => { setForm({ ...form, fecha: e.target.value }); setFaltantes(f=>({...f,fecha:false})); }} /></div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={close}>Cancelar</button><button className="btn" type="submit">Programar</button></div>
          </form>
        </div></div>
      )}
    </>
  );
}
