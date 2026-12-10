/* eslint-disable react-hooks/preserve-manual-memoization */
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { oportunidadesService, cotizacionesService, tareasService } from '../services/api'
import { ESTADOS_OPP, puede, hoyISO, fmtFecha, esVencida } from '../utils/datos'

const MOTIVOS = ['Precio menor de un competidor', 'No quiso continuar', 'No hay respuesta del cliente', 'No es factible técnicamente', 'Otro (especificar en evidencia)'];

const EXT_OK = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
const TAM_MAX_KB = 10240;

function BadgeEstado({ estado }) {
  const map = { 'Nueva': 'b-azul', 'En cotización': 'b-violeta', 'En seguimiento': 'b-ambar', 'Ganada': 'b-verde', 'Perdida': 'b-rojo' };
  return <span className={`b ${map[estado] || 'b-gris'}`}>{estado}</span>;
}

export default function OportunidadDetalle() {
  const { id } = useParams();
  const { db, refreshDb, sesion, notify } = useStore();
  const o = db.oportunidades.find(x => String(x._id) === String(id) || String(x.id) === String(id));
  const oppId = o?._id || o?.id;
  const e = o ? db.empresas.find(x => String(x._id) === String(o.empresaId) || String(x.id) === String(o.empresaId) || String(x._id) === String(o.empresaId?._id)) : null;
  const cerrada = !!o && (o.estado === 'Ganada' || o.estado === 'Perdida');
  const cots = useMemo(() => db.cotizaciones.filter(c => String(c.oppId) === String(oppId) || String(c.oppId?._id) === String(oppId)).sort((a, b) => b.version - a.version || (b.fecha || '').localeCompare(a.fecha || '')), [db.cotizaciones, oppId]);
  const tareas = useMemo(() => db.tareas.filter(t => String(t.oppId) === String(oppId) || String(t.oppId?._id) === String(oppId)).sort((a, b) => (a.fechaLimite || '').localeCompare(b.fechaLimite || '')), [db.tareas, oppId]);

  const [modal, setModal] = useState(null); // 'pp' | 'estado' | 'cot' | 'tarea' | 'cierre'
  const [err, setErr] = useState('');
  const [ppForm, setPpForm] = useState({ texto: '', fecha: hoyISO() });
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [cot, setCot] = useState({ referencia: '', fecha: hoyISO(), seguimiento: true, archivo: null, archivoRaw: null });
  const [tForm, setTForm] = useState({ actividad: '', responsable: sesion?.nombre || '', fecha: hoyISO() });
  const [cierre, setCierre] = useState({ resultado: '', refPedido: '', motivo: '', evidencia: '' });

  if (!o || !e) return <div className="card"><div className="empty">Oportunidad no encontrada. <Link to="/oportunidades">Volver</Link></div></div>;

  const openPP = () => { setPpForm({ texto: o.proximaAccion?.texto || '', fecha: o.proximaAccion?.fecha || hoyISO() }); setErr(''); setModal('pp'); };
  const openEstado = () => { const opts = ESTADOS_OPP.filter(s => s !== o.estado); setNuevoEstado(opts[0] || ''); setErr(''); setModal('estado'); };
  const openCot = () => { const ult = cots[0]; setCot({ referencia: ult ? ult.referencia : 'COT-' + (1050 + (o.id || 1)), fecha: hoyISO(), seguimiento: true, archivo: null, archivoRaw: null }); setErr(''); setModal('cot'); };
  const openTarea = () => { setTForm({ actividad: '', responsable: sesion?.nombre || '', fecha: hoyISO() }); setErr(''); setModal('tarea'); };
  const openCierre = () => { setCierre({ resultado: '', refPedido: '', motivo: '', evidencia: '' }); setErr(''); setModal('cierre'); };

  const guardarPP = async (ev) => {
    ev.preventDefault();
    const texto = ppForm.texto.trim();
    if (!texto || !ppForm.fecha) { setErr('Completa los campos obligatorios para continuar.'); return; }
    try {
      const historial = [...(o.historial || []), { fecha: hoyISO(), usuario: sesion.nombre, detalle: `Próxima acción asignada: "${texto}" (${ppForm.fecha}).` }];
      await oportunidadesService.update(oppId, { proximaAccion: { texto, fecha: ppForm.fecha }, historial });
      await refreshDb();
      setModal(null);
      notify('Próxima acción guardada.');
    } catch (error) {
      console.error(error);
      setErr('Error al guardar próxima acción.');
    }
  };

  const guardarEstado = async (ev) => {
    ev.preventDefault();
    if (!nuevoEstado) return;
    try {
      const prev = o.estado;
      const historial = [...(o.historial || []), { fecha: hoyISO(), usuario: sesion.nombre, detalle: `Estado: ${prev} → ${nuevoEstado}.` }];
      await oportunidadesService.update(oppId, { estado: nuevoEstado, historial });
      await refreshDb();
      setModal(null);
      notify(`Estado actualizado a "${nuevoEstado}".`);
    } catch (error) {
      console.error(error);
      setErr('Error al actualizar estado.');
    }
  };

  const onFile = (file) => {
    if (!file) { setCot(c => ({ ...c, archivo: null, archivoRaw: null })); return; }
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const kb = Math.round(file.size / 1024);
    if (ext !== 'pdf') { setErr('Solo se permiten archivos PDF para visualización directa.'); setCot(c => ({ ...c, archivo: null, archivoRaw: null })); return; }
    if (kb > TAM_MAX_KB) { setErr('El archivo supera el límite de 10 MB.'); setCot(c => ({ ...c, archivo: null, archivoRaw: null })); return; }
    setErr(''); setCot(c => ({ ...c, archivo: { nombre: file.name, sizeKb: kb }, archivoRaw: file }));
  };

  const guardarCot = async (ev) => {
    ev.preventDefault();
    const ref = cot.referencia.trim();
    if (!ref || !cot.fecha) { setErr('Completa los campos obligatorios para continuar.'); return; }
    if (!cot.archivoRaw) { setErr('Adjunte el archivo PDF de la propuesta (máximo 10 MB).'); return; }
    try {
      const formData = new FormData();
      formData.append('oppId', oppId);
      formData.append('referencia', ref);
      formData.append('fecha', cot.fecha);
      formData.append('archivo', cot.archivoRaw);
      formData.append('seguimiento', cot.seguimiento ? 'true' : 'false');
      formData.append('vigente', 'true');

      await cotizacionesService.create(formData);
      
      const misma = cots.filter(c => c.referencia === ref);
      const version = misma.length ? Math.max(...misma.map(c => c.version)) + 1 : 1;
      const historial = [...(o.historial || []), { fecha: hoyISO(), usuario: sesion.nombre, detalle: `Cotización ${ref} v${version} guardada (PDF subido).` }];
      await oportunidadesService.update(oppId, { historial });
      
      await refreshDb();
      setModal(null);
      notify('Cotización guardada como versión vigente.');
    } catch (error) {
      console.error(error);
      setErr('Error al guardar cotización y subir PDF.');
    }
  };

  const verPdf = (url) => {
    if (!url) {
      notify('Esta versión antigua no tiene un PDF asociado.', 'warn');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const guardarTarea = async (ev) => {
    ev.preventDefault();
    const act = tForm.actividad.trim();
    if (act.length < 5 || !tForm.fecha) { setErr('Completa los campos obligatorios para continuar.'); return; }
    try {
      await tareasService.create({ oppId, actividad: act, responsable: tForm.responsable, fechaLimite: tForm.fecha, estado: 'Pendiente', fechaReal: null });
      const historial = [...(o.historial || []), { fecha: hoyISO(), usuario: sesion.nombre, detalle: `Tarea programada: "${act}" (vence ${tForm.fecha}).` }];
      await oportunidadesService.update(oppId, { historial });
      await refreshDb();
      setModal(null);
      notify('Tarea programada.');
    } catch (error) {
      console.error(error);
      setErr('Error al programar tarea.');
    }
  };

  const completarTarea = async (tid) => {
    try {
      const rFecha = hoyISO();
      await tareasService.update(tid, { estado: 'Completada', fechaReal: rFecha });
      const historial = [...(o.historial || []), { fecha: hoyISO(), usuario: sesion.nombre, detalle: `Tarea completada.` }];
      await oportunidadesService.update(oppId, { historial });
      await refreshDb();
      notify('Tarea completada.');
    } catch (error) {
      console.error(error);
      notify('Error al completar tarea.', 'error');
    }
  };

  const guardarCierre = async (ev) => {
    ev.preventDefault();
    if (!cierre.resultado) { setErr('Selecciona el resultado del cierre para continuar.'); return; }
    if (cierre.resultado === 'Ganada' && !cierre.refPedido.trim()) { setErr('Completa los campos obligatorios para continuar.'); return; }
    if (cierre.resultado === 'Perdida' && !cierre.motivo) { setErr('Completa los campos obligatorios para continuar.'); return; }
    try {
      const cierreObj = { resultado: cierre.resultado, refPedido: cierre.refPedido.trim(), motivo: cierre.motivo, evidencia: cierre.evidencia.trim(), fecha: hoyISO(), usuario: sesion.nombre };
      const historial = [...(o.historial || []), { fecha: hoyISO(), usuario: sesion.nombre, detalle: `Cierre: ${cierreObj.resultado}.` }];
      await oportunidadesService.update(oppId, {
        cierre: cierreObj,
        proximaAccion: null,
        estado: cierre.resultado,
        historial
      });
      await refreshDb();
      setModal(null);
      notify(`Oportunidad cerrada como ${cierre.resultado}.`);
    } catch (error) {
      console.error(error);
      setErr('Error al registrar cierre.');
    }
  };

  const vencPP = !!(o.proximaAccion && esVencida(o.proximaAccion.fecha));

  return (
    <>
      <div className="crumbs"><Link to="/oportunidades">Oportunidades</Link> / {o.ref}</div>
      <div className="card hero">
        <div>
          <h1>{o.ref} <BadgeEstado estado={o.estado} /></h1>
          <p className="small muted">Empresa: <Link to={`/empresa/${e._id || e.id}`}>{e.nombre}</Link> · Creada el {fmtFecha(o.createdAt)}</p>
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
            <tbody>{cots.map(c => <tr key={c._id || c.id} className={c.pdfUrl ? 'clickable' : ''} onClick={() => verPdf(c.pdfUrl)} title={c.pdfUrl ? 'Clic para abrir PDF' : 'Sin PDF disponible'}><td>{c.referencia}</td><td>v{c.version}</td><td>{fmtFecha(c.fecha)}</td><td className="ocultar-movil small">{c.archivo?.nombre} ({c.archivo?.sizeKb} KB)</td><td>{c.vigente ? <span className="b b-verde">Vigente</span> : <span className="b b-gris">Anterior</span>}</td></tr>)}</tbody>
          </table></div>
        )}
        <p className="tiny muted" style={{ marginTop: 10 }}>Al guardar una nueva versión, la anterior se conserva como “Anterior” y se programa una tarea de seguimiento a 5 días. <b>Haz clic en una fila para abrir su PDF en una pestaña nueva.</b></p>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Tareas de seguimiento</h2>{!cerrada && puede(sesion,'registrar') && <button className="btn mini" onClick={openTarea}>+ Programar tarea</button>}</div>
        {tareas.length === 0 ? <div className="empty">Sin tareas programadas.</div> : (
          <div className="table-wrap"><table><thead><tr><th scope="col">Tarea</th><th scope="col" className="ocultar-movil">Responsable</th><th scope="col">Vence</th><th scope="col">Estado</th><th scope="col"></th></tr></thead>
            <tbody>{tareas.map(x => {
              const tid = x._id || x.id;
              const venc = x.estado === 'Pendiente' && esVencida(x.fechaLimite);
              return <tr key={tid}><td>{x.actividad}</td><td className="ocultar-movil">{x.responsable}</td><td><span style={venc ? { color: 'var(--red)', fontWeight: 700 } : undefined}>{fmtFecha(x.fechaLimite)}</span></td><td>{x.estado === 'Completada' ? <span className="b b-verde">Completada {x.fechaReal && x.fechaReal <= x.fechaLimite ? 'a tiempo' : 'a destiempo'}</span> : (venc ? <span className="b b-rojo">Atrasada</span> : <span className="b b-gris">Pendiente</span>)}</td><td>{x.estado === 'Pendiente' ? (puede(sesion,'registrar') && <button className="btn mini" onClick={() => completarTarea(tid)}>Marcar completada</button>) : <span className="tiny muted">el {fmtFecha(x.fechaReal)}</span>}</td></tr>;
            })}</tbody>
          </table></div>
        )}
        <p className="tiny muted" style={{ marginTop: 10 }}>El silencio del cliente no cierra la oportunidad por sí solo: se crea una tarea de seguimiento.</p>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Historial de cambios</h2></div>
        <ul className="tl">{[...(o.historial || [])].reverse().map((h, i) => <li key={i}><b>{fmtFecha(h.fecha)}</b> · {h.usuario}<div className="small muted">{h.detalle}</div></li>)}</ul>
      </div>

      {modal === 'pp' && (
        <div className="modal-bg show" role="dialog" aria-modal="true"><div className="modal">
          <div className="m-head"><h2>Asignar próxima acción — {o.ref}</h2><button className="m-x" onClick={() => setModal(null)}>✕</button></div>
          <form onSubmit={guardarPP}>
            <div className="form-grid">
              <div className="field d"><label>Nueva próxima acción <span className="req">*</span></label><input value={ppForm.texto} onChange={ev => setPpForm({ ...ppForm, texto: ev.target.value })} /></div>
              <div className="field d"><label>Fecha límite <span className="req">*</span></label><input type="date" value={ppForm.fecha} onChange={ev => setPpForm({ ...ppForm, fecha: ev.target.value })} /></div>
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
              <select value={nuevoEstado} onChange={ev => setNuevoEstado(ev.target.value)}>{ESTADOS_OPP.filter(s => s !== o.estado).map(s => <option key={s}>{s}</option>)}</select>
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
              <div className="field"><label>Referencia <span className="req">*</span></label><input value={cot.referencia} onChange={ev => setCot({ ...cot, referencia: ev.target.value })} /><div className="ayuda">Misma referencia = nueva versión de la propuesta.</div></div>
              <div className="field"><label>Fecha <span className="req">*</span></label><input type="date" value={cot.fecha} onChange={ev => setCot({ ...cot, fecha: ev.target.value })} /></div>
              <div className="field d"><label>Archivo de la propuesta <span className="req">*</span> (PDF únicamente, máx. 10 MB)</label>
                <input type="file" accept=".pdf" onChange={ev => onFile(ev.target.files?.[0])} />
                <div className="ayuda">{cot.archivo ? <span style={{ color: 'var(--verde)', fontWeight: 700 }}>{cot.archivo.nombre} · {cot.archivo.sizeKb} KB — formato válido ✓</span> : 'Seleccione un archivo PDF.'}</div>
              </div>
              <div className="field d"><label style={{ cursor: 'pointer' }}><input type="checkbox" checked={cot.seguimiento} onChange={ev => setCot({ ...cot, seguimiento: ev.target.checked })} style={{ marginRight: 6 }} /> Programar tarea de seguimiento a 5 días</label></div>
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
              <div className="field d"><label>Actividad <span className="req">*</span></label><input value={tForm.actividad} onChange={ev => setTForm({ ...tForm, actividad: ev.target.value })} placeholder="p. ej. Llamar para respuesta a cotización" /></div>
              <div className="field"><label>Responsable <span className="req">*</span></label><select value={tForm.responsable} onChange={ev => setTForm({ ...tForm, responsable: ev.target.value })}>{db.usuarios.map(u => <option key={u._id || u.id} value={u.nombre}>{u.nombre}</option>)}</select></div>
              <div className="field"><label>Fecha límite <span className="req">*</span></label><input type="date" value={tForm.fecha} onChange={ev => setTForm({ ...tForm, fecha: ev.target.value })} /></div>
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
              {cierre.resultado === 'Ganada' && <div className="field d"><label>Referencia del pedido <span className="req">*</span> (obligatoria si es Ganada)</label><input value={cierre.refPedido} onChange={ev => setCierre({ ...cierre, refPedido: ev.target.value })} placeholder="PED-XXXX" /></div>}
              {cierre.resultado === 'Perdida' && <div className="field d"><label>Motivo <span className="req">*</span> (obligatorio si es Perdida)</label>
                <select value={cierre.motivo} onChange={ev => setCierre({ ...cierre, motivo: ev.target.value })}><option value="">Seleccione motivo...</option>{MOTIVOS.map(m => <option key={m}>{m}</option>)}</select>
                <div className="ayuda">La falta de respuesta del cliente no genera un cierre automático: aquí se registra una decisión tomada por el equipo.</div>
              </div>}
              <div className="field d"><label>Evidencia (documento o resumen)</label><input value={cierre.evidencia} onChange={ev => setCierre({ ...cierre, evidencia: ev.target.value })} placeholder="p. ej. correo de confirmación / acta" /></div>
            </div>
            <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
            <div className="m-pie"><button type="button" className="btn secundario" onClick={() => setModal(null)}>Cancelar</button><button className="btn" type="submit">Registrar cierre</button></div>
          </form>
        </div></div>
      )}
    </>
  );
}
