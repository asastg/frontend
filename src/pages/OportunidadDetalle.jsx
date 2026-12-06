import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { ESTADOS_OPP, puede, nuevaId, hoyISO, fmtFecha, esVencida } from '../utils/datos'

const MOTIVOS = ['Precio menor de un competidor', 'No quiso continuar', 'No hay respuesta del cliente', 'No es factible técnicamente', 'Otro (especificar en evidencia)'];

const EXT_OK = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
const TAM_MAX_KB = 10240;

function BadgeEstado({ estado }) {
  const map = { 'Nueva': 'b-azul', 'En cotización': 'b-violeta', 'En seguimiento': 'b-ambar', 'Ganada': 'b-verde', 'Perdida': 'b-rojo' };
  return <span className={`b ${map[estado] || 'b-gris'}`}>{estado}</span>;
}

export default function OportunidadDetalle() {
  const { id } = useParams();
  const { db, update, sesion, notify } = useStore();
  const o = db.oportunidades.find(x => x.id === Number(id));
  const e = o ? db.empresas.find(x => x.id === o.empresaId) : null;
  const cerrada = !!o && (o.estado === 'Ganada' || o.estado === 'Perdida');
  const cots = useMemo(() => db.cotizaciones.filter(c => c.oppId === o?.id).sort((a, b) => b.version - a.version || (b.fecha || '').localeCompare(a.fecha || '')), [db.cotizaciones, o?.id]);
  const tareas = useMemo(() => db.tareas.filter(t => t.oppId === o?.id).sort((a, b) => (a.fechaLimite || '').localeCompare(b.fechaLimite || '')), [db.tareas, o?.id]);

  const [modal, setModal] = useState(null); // 'pp' | 'estado' | 'cot' | 'tarea' | 'cierre'
  const [err, setErr] = useState('');
  const [ppForm, setPpForm] = useState({ texto: '', fecha: hoyISO() });
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [cot, setCot] = useState({ referencia: '', fecha: hoyISO(), seguimiento: true, archivo: null });
  const [tForm, setTForm] = useState({ actividad: '', responsable: sesion?.nombre || '', fecha: hoyISO() });
  const [cierre, setCierre] = useState({ resultado: '', refPedido: '', motivo: '', evidencia: '' });

  if (!o || !e) return <div className="card"><div className="empty">Oportunidad no encontrada. <Link to="/oportunidades">Volver</Link></div></div>;

  const log = (d, detalle) => { d.oportunidades.find(x => x.id === o.id).historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle }); };
  const openPP = () => { setPpForm({ texto: o.proximaAccion?.texto || '', fecha: o.proximaAccion?.fecha || hoyISO() }); setErr(''); setModal('pp'); };
  const openEstado = () => { const opts = ESTADOS_OPP.filter(s => s !== o.estado); setNuevoEstado(opts[0] || ''); setErr(''); setModal('estado'); };
  const openCot = () => { const ult = cots[0]; setCot({ referencia: ult ? ult.referencia : 'COT-' + (1050 + o.id), fecha: hoyISO(), seguimiento: true, archivo: null }); setErr(''); setModal('cot'); };
  const openTarea = () => { setTForm({ actividad: '', responsable: sesion?.nombre || '', fecha: hoyISO() }); setErr(''); setModal('tarea'); };
  const openCierre = () => { setCierre({ resultado: '', refPedido: '', motivo: '', evidencia: '' }); setErr(''); setModal('cierre'); };

  const guardarPP = (ev) => {
    ev.preventDefault();
    const texto = ppForm.texto.trim();
    if (!texto || !ppForm.fecha) { setErr('Completa los campos obligatorios para continuar.'); return; }
    update(d => { const x = d.oportunidades.find(x => x.id === o.id); x.proximaAccion = { texto, fecha: ppForm.fecha }; log(d, `Próxima acción asignada: "${texto}" (${ppForm.fecha}).`); });
    setModal(null);
    notify('Próxima acción guardada.');
  };
  const guardarEstado = (ev) => {
    ev.preventDefault();
    if (!nuevoEstado) return;
    update(d => { const x = d.oportunidades.find(x => x.id === o.id); const prev = x.estado; x.estado = nuevoEstado; log(d, `Estado: ${prev} → ${nuevoEstado}.`); });
    setModal(null);
    notify(`Estado actualizado a "${nuevoEstado}".`);
  };
  const onFile = (file) => {
    if (!file) { setCot(c => ({ ...c, archivo: null })); return; }
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const kb = Math.round(file.size / 1024);
    if (!EXT_OK.includes(ext)) { setErr('Formato no admitido. Solo PDF, Word o Excel.'); setCot(c => ({ ...c, archivo: null })); return; }
    if (kb > TAM_MAX_KB) { setErr('El archivo supera el límite de 10 MB.'); setCot(c => ({ ...c, archivo: null })); return; }
    setErr(''); setCot(c => ({ ...c, archivo: { nombre: file.name, sizeKb: kb } }));
  };
  const guardarCot = (ev) => {
    ev.preventDefault();
    const ref = cot.referencia.trim();
    if (!ref || !cot.fecha) { setErr('Completa los campos obligatorios para continuar.'); return; }
    if (!cot.archivo) { setErr('Adjunte el archivo de la propuesta (PDF, Word o Excel, máximo 10 MB).'); return; }
    update(d => {
      const misma = d.cotizaciones.filter(c => c.oppId === o.id && c.referencia === ref);
      const version = misma.length ? Math.max(...misma.map(c => c.version)) + 1 : 1;
      misma.forEach(c => { c.vigente = false; });
      d.cotizaciones.push({ id: nuevaId(d.cotizaciones), oppId: o.id, referencia: ref, version, fecha: cot.fecha, archivo: cot.archivo, vigente: true });
      const x = d.oportunidades.find(x => x.id === o.id);
      x.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: `Cotización ${ref} v${version} guardada. Ahora es la versión vigente.` });
      if (cot.seguimiento) {
        const dup = d.tareas.find(t => t.oppId === o.id && t.estado === 'Pendiente' && t.actividad.startsWith('Seguimiento de cotización ' + ref));
        if (!dup) {
          const dd = new Date(); dd.setDate(dd.getDate() + 5);
          const dISO = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0');
          d.tareas.push({ id: nuevaId(d.tareas), oppId: o.id, actividad: `Seguimiento de cotización ${ref} v${version}.`, responsable: sesion.nombre, fechaLimite: dISO, estado: 'Pendiente', fechaReal: null });
          x.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: 'Tarea de seguimiento programada a 5 días.' });
        } else {
          x.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: 'Ya existía seguimiento pendiente; no se duplicó la tarea.' });
        }
      }
    });
    setModal(null);
    notify('Cotización guardada como versión vigente.');
  };
  const guardarTarea = (ev) => {
    ev.preventDefault();
    const act = tForm.actividad.trim();
    if (act.length < 5 || !tForm.fecha) { setErr('Completa los campos obligatorios para continuar.'); return; }
    const dup = db.tareas.find(x => x.oppId === o.id && x.estado === 'Pendiente' && x.actividad === act);
    if (dup) { setErr('Ya existe una tarea pendiente idéntica para esta oportunidad; no se duplica.'); return; }
    update(d => {
      d.tareas.push({ id: nuevaId(d.tareas), oppId: o.id, actividad: act, responsable: tForm.responsable, fechaLimite: tForm.fecha, estado: 'Pendiente', fechaReal: null });
      log(d, `Tarea programada: "${act}" (vence ${tForm.fecha}).`);
    });
    setModal(null);
    notify('Tarea programada.');
  };
  const completarTarea = (tid) => {
    update(d => {
      const t = d.tareas.find(x => x.id === tid);
      if (!t || t.estado !== 'Pendiente') return;
      t.estado = 'Completada'; t.fechaReal = hoyISO();
      const x = d.oportunidades.find(x => x.id === o.id);
      if (x) x.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: `Tarea completada: "${t.actividad}" (fecha real ${t.fechaReal}${t.fechaReal < t.fechaLimite ? ', antes del vencimiento.' : t.fechaReal === t.fechaLimite ? ', en el límite.' : ', tarde)'}).` });
    });
    notify('Tarea completada.');
  };
  const guardarCierre = (ev) => {
    ev.preventDefault();
    if (!cierre.resultado) { setErr('Selecciona el resultado del cierre para continuar.'); return; }
    if (cierre.resultado === 'Ganada' && !cierre.refPedido.trim()) { setErr('Completa los campos obligatorios para continuar.'); return; }
    if (cierre.resultado === 'Perdida' && !cierre.motivo) { setErr('Completa los campos obligatorios para continuar.'); return; }
    update(d => {
      const x = d.oportunidades.find(x => x.id === o.id);
      x.cierre = { resultado: cierre.resultado, refPedido: cierre.refPedido.trim(), motivo: cierre.motivo, evidencia: cierre.evidencia.trim(), fecha: hoyISO(), usuario: sesion.nombre };
      x.proximaAccion = null;
      x.historial.push({ fecha: hoyISO(), usuario: sesion.nombre, detalle: `Cierre: ${x.cierre.resultado}${x.cierre.refPedido ? ' (pedido ' + x.cierre.refPedido + ')' : ''}${x.cierre.motivo ? '; motivo: ' + x.cierre.motivo : ''}.` });
      x.estado = x.cierre.resultado;
    });
    setModal(null);
    notify(`Oportunidad cerrada como ${cierre.resultado}.`);
  };

  const vencPP = !!(o.proximaAccion && esVencida(o.proximaAccion.fecha));

  return (
    <>
      <div className="crumbs"><Link to="/oportunidades">Oportunidades</Link> / {o.ref}</div>
      <div className="card hero">
        <div>
          <h1>{o.ref} <BadgeEstado estado={o.estado} /></h1>
          <p className="small muted">Empresa: <Link to={`/empresa/${e.id}`}>{e.nombre}</Link> · Creada el {fmtFecha(o.createdAt)}</p>
          <p>{o.necesidad}</p>
        </div>
        <div className="acciones-hero">
          {!cerrada && puede(sesion, 'cotizar') && <button className="btn" onClick={openEstado}>Cambiar estado</button>}
          {!cerrada && puede(sesion, 'registrar') && <button className="btn secundario" onClick={openCierre}>Registrar cierre</button>}
        </div>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Información y seguimiento</h2></div>
        <div className="info-fila"><span className="k">Producto de interés</span><span><span className="b b-azul">{o.producto}</span></span></div>
        <div className="info-fila"><span className="k">Origen</span><span>{o.origen}</span></div>
        <div className="info-fila"><span className="k">Responsable</span><span>{o.responsable}</span></div>
        <div className="info-fila"><span className="k">Próxima acción</span><span>
          {cerrada ? <span className="muted">La oportunidad está cerrada; no requiere próxima acción.</span>
            : o.proximaAccion ? <><span className="pp-texto">{o.proximaAccion.texto}</span><div className="meta pp-fecha" style={vencPP ? { color: 'var(--red)', fontWeight: 700 } : undefined}>Vence: {fmtFecha(o.proximaAccion.fecha)}{vencPP ? ' · vencida' : ''}</div>{puede(sesion,'registrar') && <button className="btn link-a" onClick={openPP}>Cambiar</button>}</>
            : <div className="alerta a-ambar" style={{ margin: '2px 0 6px' }}><div><b>Oportunidad abierta sin próxima acción con fecha.</b> {puede(sesion,'registrar') && <button className="btn link-a" onClick={openPP}>Asignar ahora</button>}</div></div>}
        </span></div>
        <div className="info-fila"><span className="k">Resultado</span><span>
          {cerrada && o.cierre
            ? <><BadgeEstado estado={o.cierre.resultado} /> <span className="tiny muted">Cerrada el {fmtFecha(o.cierre.fecha)} por {o.cierre.usuario}{o.cierre.refPedido ? ` · Pedido ${o.cierre.refPedido}` : ''}{o.cierre.motivo ? ` · Motivo: ${o.cierre.motivo}` : ''}{o.cierre.evidencia ? ` · Evidencia: ${o.cierre.evidencia}` : ''}</span></>
            : <span className="muted">Abierta</span>}
        </span></div>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Cotizaciones y versiones</h2>{!cerrada && puede(sesion,'cotizar') && <button className="btn mini" onClick={openCot}>+ Nueva versión</button>}</div>
        {cots.length === 0 ? <div className="empty">Sin cotizaciones registradas. La propuesta vigente quedará aquí con sus versiones.</div> : (
          <div className="table-wrap"><table><thead><tr><th scope="col">Referencia</th><th scope="col">Versión</th><th scope="col">Fecha</th><th scope="col" className="ocultar-movil">Archivo</th><th scope="col">Estado</th></tr></thead>
            <tbody>{cots.map(c => <tr key={c.id}><td>{c.referencia}</td><td>v{c.version}</td><td>{fmtFecha(c.fecha)}</td><td className="ocultar-movil small">{c.archivo?.nombre} ({c.archivo?.sizeKb} KB)</td><td>{c.vigente ? <span className="b b-verde">Vigente</span> : <span className="b b-gris">Anterior</span>}</td></tr>)}</tbody>
          </table></div>
        )}
        <p className="tiny muted" style={{ marginTop: 10 }}>Al guardar una nueva versión, la anterior se conserva como “Anterior” y se programa una tarea de seguimiento a 5 días.</p>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Tareas de seguimiento</h2>{!cerrada && puede(sesion,'registrar') && <button className="btn mini" onClick={openTarea}>+ Programar tarea</button>}</div>
        {tareas.length === 0 ? <div className="empty">Sin tareas programadas.</div> : (
          <div className="table-wrap"><table><thead><tr><th scope="col">Tarea</th><th scope="col" className="ocultar-movil">Responsable</th><th scope="col">Vence</th><th scope="col">Estado</th><th scope="col"></th></tr></thead>
            <tbody>{tareas.map(x => {
              const venc = x.estado === 'Pendiente' && esVencida(x.fechaLimite);
              return <tr key={x.id}><td>{x.actividad}</td><td className="ocultar-movil">{x.responsable}</td><td><span style={venc ? { color: 'var(--red)', fontWeight: 700 } : undefined}>{fmtFecha(x.fechaLimite)}</span></td><td>{x.estado === 'Completada' ? <span className="b b-verde">Completada {x.fechaReal && x.fechaReal <= x.fechaLimite ? 'a tiempo' : 'a destiempo'}</span> : (venc ? <span className="b b-rojo">Atrasada</span> : <span className="b b-gris">Pendiente</span>)}</td><td>{x.estado === 'Pendiente' ? (puede(sesion,'registrar') && <button className="btn mini" onClick={() => completarTarea(x.id)}>Marcar completada</button>) : <span className="tiny muted">el {fmtFecha(x.fechaReal)}</span>}</td></tr>;
            })}</tbody>
          </table></div>
        )}
        <p className="tiny muted" style={{ marginTop: 10 }}>El silencio del cliente no cierra la oportunidad por sí solo: se crea una tarea de seguimiento.</p>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Historial de cambios</h2></div>
        <ul className="tl">{[...o.historial].reverse().map((h, i) => <li key={i}><b>{fmtFecha(h.fecha)}</b> · {h.usuario}<div className="small muted">{h.detalle}</div></li>)}</ul>
      </div>

      {modal === 'pp' && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Asignar próxima acción — {o.ref}</h2><button className="m-x" onClick={() => setModal(null)}>✕</button></div>
          <form onSubmit={guardarPP}>
            <div className="form-grid">
              <div className="field d"><label>Nueva próxima acción <span className="req">*</span></label><input value={ppForm.texto} onChange={e => setPpForm({ ...ppForm, texto: e.target.value })} /></div>
              <div className="field d"><label>Fecha límite <span className="req">*</span></label><input type="date" value={ppForm.fecha} onChange={e => setPpForm({ ...ppForm, fecha: e.target.value })} /></div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => setModal(null)}>Cancelar</button><button className="btn" type="submit">Guardar</button></div>
          </form>
        </div></div>
      )}

      {modal === 'estado' && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Cambiar estado — {o.ref}</h2><button className="m-x" onClick={() => setModal(null)}>✕</button></div>
          <form onSubmit={guardarEstado}>
            <p className="small muted" style={{ marginTop: 6 }}>Estado actual: <BadgeEstado estado={o.estado} /></p>
            <div className="field" style={{ marginTop: 10 }}><label>Nuevo estado <span className="req">*</span></label>
              <select value={nuevoEstado} onChange={e => setNuevoEstado(e.target.value)}>{ESTADOS_OPP.filter(s => s !== o.estado).map(s => <option key={s}>{s}</option>)}</select>
              <div className="ayuda">"Ganada" y "Perdida" solo se registran por el botón "Registrar cierre".</div>
            </div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => setModal(null)}>Cancelar</button><button className="btn" type="submit">Cambiar</button></div>
          </form>
        </div></div>
      )}

      {modal === 'cot' && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Nueva versión de cotización — {o.ref}</h2><button className="m-x" onClick={() => setModal(null)}>✕</button></div>
          <form onSubmit={guardarCot}>
            <div className="form-grid">
              <div className="field"><label>Referencia <span className="req">*</span></label><input value={cot.referencia} onChange={e => setCot({ ...cot, referencia: e.target.value })} /><div className="ayuda">Misma referencia = nueva versión de la propuesta.</div></div>
              <div className="field"><label>Fecha <span className="req">*</span></label><input type="date" value={cot.fecha} onChange={e => setCot({ ...cot, fecha: e.target.value })} /></div>
              <div className="field d"><label>Archivo de la propuesta <span className="req">*</span> (PDF, Word o Excel, máx. 10 MB)</label>
                <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={e => onFile(e.target.files?.[0])} />
                <div className="ayuda">{cot.archivo ? <span style={{ color: 'var(--verde)', fontWeight: 700 }}>{cot.archivo.nombre} · {cot.archivo.sizeKb} KB — formato válido ✓</span> : 'Seleccione un archivo.'}</div>
              </div>
              <div className="field d"><label style={{ cursor: 'pointer' }}><input type="checkbox" checked={cot.seguimiento} onChange={e => setCot({ ...cot, seguimiento: e.target.checked })} style={{ marginRight: 6 }} /> Programar tarea de seguimiento a 5 días</label></div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => setModal(null)}>Cancelar</button><button className="btn" type="submit">Guardar versión</button></div>
          </form>
        </div></div>
      )}

      {modal === 'tarea' && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Programar tarea — {o.ref}</h2><button className="m-x" onClick={() => setModal(null)}>✕</button></div>
          <form onSubmit={guardarTarea}>
            <div className="form-grid">
              <div className="field d"><label>Actividad <span className="req">*</span></label><input value={tForm.actividad} onChange={e => setTForm({ ...tForm, actividad: e.target.value })} placeholder="p. ej. Llamar para respuesta a cotización" /></div>
              <div className="field"><label>Responsable <span className="req">*</span></label><select value={tForm.responsable} onChange={e => setTForm({ ...tForm, responsable: e.target.value })}>{db.usuarios.map(u => <option key={u.id} value={u.nombre}>{u.nombre}</option>)}</select></div>
              <div className="field"><label>Fecha límite <span className="req">*</span></label><input type="date" value={tForm.fecha} onChange={e => setTForm({ ...tForm, fecha: e.target.value })} /></div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => setModal(null)}>Cancelar</button><button className="btn" type="submit">Programar</button></div>
          </form>
        </div></div>
      )}

      {modal === 'cierre' && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Registrar cierre — {o.ref}</h2><button className="m-x" onClick={() => setModal(null)}>✕</button></div>
          <form onSubmit={guardarCierre}>
            <div className="form-grid">
              <div className="field d"><label>Resultado <span className="req">*</span></label>
                <label style={{ display: 'block', padding: '5px 0' }}><input type="radio" name="res" checked={cierre.resultado === 'Ganada'} onChange={() => setCierre({ ...cierre, resultado: 'Ganada' })} style={{ marginRight: 6 }} /> Ganada (el cliente confirmó pedido)</label>
                <label style={{ display: 'block', padding: '5px 0' }}><input type="radio" name="res" checked={cierre.resultado === 'Perdida'} onChange={() => setCierre({ ...cierre, resultado: 'Perdida' })} style={{ marginRight: 6 }} /> Perdida (con motivo registrado)</label>
              </div>
              {cierre.resultado === 'Ganada' && <div className="field d"><label>Referencia del pedido <span className="req">*</span> (obligatoria si es Ganada)</label><input value={cierre.refPedido} onChange={e => setCierre({ ...cierre, refPedido: e.target.value })} placeholder="PED-XXXX" /></div>}
              {cierre.resultado === 'Perdida' && <div className="field d"><label>Motivo <span className="req">*</span> (obligatorio si es Perdida)</label>
                <select value={cierre.motivo} onChange={e => setCierre({ ...cierre, motivo: e.target.value })}><option value="">Seleccione motivo...</option>{MOTIVOS.map(m => <option key={m}>{m}</option>)}</select>
                <div className="ayuda">La falta de respuesta del cliente no genera un cierre automático: aquí se registra una decisión tomada por el equipo.</div>
              </div>}
              <div className="field d"><label>Evidencia (documento o resumen)</label><input value={cierre.evidencia} onChange={e => setCierre({ ...cierre, evidencia: e.target.value })} placeholder="p. ej. correo de confirmación / acta" /></div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => setModal(null)}>Cancelar</button><button className="btn" type="submit">Registrar cierre</button></div>
          </form>
        </div></div>
      )}
    </>
  );
}
