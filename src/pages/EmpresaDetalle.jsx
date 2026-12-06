import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { MEDIOS, TIPOS_COM, puede, nuevaId, hoyISO, fmtFecha } from '../utils/datos'

export default function EmpresaDetalle() {
  const { id } = useParams();
  const { db, update, sesion, notify } = useStore();
  const nav = useNavigate();
  const e = db.empresas.find(x => x.id === Number(id));
  const [tabCom, setTabCom] = useState(false);
  const [formC, setFormC] = useState({ nombre: '', cargo: '', correo: '', telefono: '', autorizado: false, soporte: '' });
  const [formCom, setFormCom] = useState({ tipo: TIPOS_COM[0], medio: MEDIOS[0], fecha: hoyISO(), resumen: '' });
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});
  const [resaltado, setResaltado] = useState(null);
  const rowRefs = useRef({});

  const contactos = useMemo(() => db.contactos.filter(c => c.empresaId === e?.id).sort((a,b)=>b.id-a.id), [db.contactos, e?.id]);
  const comunicaciones = useMemo(() => db.comunicaciones.filter(c => c.empresaId === e?.id).sort((a,b)=> (b.fecha||'').localeCompare(a.fecha||'') || b.id - a.id), [db.comunicaciones, e?.id]);
  const opps = useMemo(() => db.oportunidades.filter(o => o.empresaId === e?.id).sort((a,b)=>b.id-a.id), [db.oportunidades, e?.id]);

  useEffect(() => {
    if (!resaltado) return;
    const el = rowRefs.current[resaltado];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t = setTimeout(() => setResaltado(null), 2600);
    return () => clearTimeout(t);
  }, [resaltado, contactos.length, comunicaciones.length]);

  if (!e) return <div className="card"><div className="empty">Cliente no encontrado. <Link to="/empresas">Volver</Link></div></div>;

  const guardarContacto = (ev) => {
    ev.preventDefault();
    const f = {};
    if (!formC.nombre.trim()) f.cNombre = true;
    if (!formC.autorizado) f.cAut = true;
    if (!formC.soporte.trim()) f.cSoporte = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    const nid = nuevaId(db.contactos);
    update(d => { d.contactos.push({ id: nid, empresaId: e.id, ...formC, nombre: formC.nombre.trim(), cargo: formC.cargo.trim(), correo: formC.correo.trim(), telefono: formC.telefono.trim(), soporte: formC.soporte.trim() }); });
    setFormC({ nombre: '', cargo: '', correo: '', telefono: '', autorizado: false, soporte: '' }); setErr(''); setFaltantes({});
    setResaltado(`c-${nid}`);
    notify('Contacto guardado.');
  };

  const guardarCom = (ev) => {
    ev.preventDefault();
    const f = {};
    if (!formCom.resumen.trim()) f.resumen = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    const nid = nuevaId(db.comunicaciones);
    update(d => { d.comunicaciones.push({ id: nid, empresaId: e.id, oppId: null, ...formCom, resumen: formCom.resumen.trim(), usuario: sesion.nombre }); });
    setFormCom({ tipo: TIPOS_COM[0], medio: MEDIOS[0], fecha: hoyISO(), resumen: '' }); setTabCom(false); setErr(''); setFaltantes({});
    setResaltado(`m-${nid}`);
    notify('Comunicación registrada.');
  };

  const eliminar = () => {
    if (!confirm(`Se eliminará ${e.nombre} y sus registros asociados. ¿Continuar?`)) return;
    update(d => {
      const oppIds = new Set(d.oportunidades.filter(o => o.empresaId === e.id).map(o => o.id));
      d.cotizaciones = d.cotizaciones.filter(c => !oppIds.has(c.oppId));
      d.tareas = d.tareas.filter(t => !oppIds.has(t.oppId));
      d.comunicaciones = d.comunicaciones.filter(c => c.empresaId !== e.id && !oppIds.has(c.oppId));
      d.oportunidades = d.oportunidades.filter(o => o.empresaId !== e.id);
      d.contactos = d.contactos.filter(c => c.empresaId !== e.id);
      d.empresas = d.empresas.filter(x => x.id !== e.id);
    });
    nav('/empresas');
  };

  return (
    <>
      <div className="crumbs"><Link to="/empresas">Clientes potenciales</Link> / {e.nombre}</div>
      <div className="hero">
        <div>
          <h1>{e.nombre}</h1>
          <p className="small muted">NIT {e.nit || 'no registrado'} · {e.sector} · {e.ubicacion || 'Sin ubicación'}</p>
          <p className="small muted">Fuente: {e.fuente} · Estado: <span className={`b ${e.estado === 'Interesado' ? 'b-verde' : e.estado === 'Contactado' ? 'b-ambar' : 'b-gris'}`}>{e.estado || 'Pendiente de contactar'}</span></p>
          <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>{(e.productos||[]).map(p => <span key={p} className="b b-azul">{p}</span>)}</div>
        </div>
        <div className="der">
          {puede(sesion, 'eliminar') && <button className="btn peligro secundario" onClick={eliminar}>Eliminar empresa</button>}
        </div>
      </div>

      <div className="dos-col">
        <div className="card">
          <div className="titulo-bloque"><h2>Contactos</h2></div>
          {contactos.length === 0 ? <div className="empty">Sin contactos.</div> : (
            <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Cargo</th><th>Correo / Tel.</th><th>Autorización</th></tr></thead>
              <tbody>{contactos.map(c => <tr key={c.id} ref={el => { rowRefs.current[`c-${c.id}`] = el; }} className={resaltado === `c-${c.id}` ? 'fila-nueva' : ''}><td>{c.nombre}</td><td>{c.cargo || '—'}</td><td><div>{c.correo || '—'}</div><div className="meta">{c.telefono || ''}</div></td><td>{c.autorizado ? <span className="b b-verde">Autorizado</span> : <span className="b b-gris">No</span>}<div className="meta">{c.soporte}</div></td></tr>)}</tbody>
            </table></div>
          )}
          {puede(sesion, 'registrar') && (
            <form onSubmit={guardarContacto} style={{ marginTop: 14 }}>
              <h3>Agregar contacto</h3>
              <div className="form-grid">
                <div className="field"><label>Nombre <span className="req">*</span></label><input className={faltantes.cNombre ? 'campo-invalido' : ''} value={formC.nombre} onChange={e=>{ setFormC({...formC,nombre:e.target.value}); setFaltantes(f=>({...f,cNombre:false})); }} /></div>
                <div className="field"><label>Cargo</label><input value={formC.cargo} onChange={e=>setFormC({...formC,cargo:e.target.value})} /></div>
                <div className="field"><label>Correo</label><input value={formC.correo} onChange={e=>setFormC({...formC,correo:e.target.value})} /></div>
                <div className="field"><label>Teléfono</label><input value={formC.telefono} onChange={e=>setFormC({...formC,telefono:e.target.value})} /></div>
                <div className="field d"><label style={faltantes.cAut ? { color: '#a63a3a', fontWeight: 700 } : undefined}><input type="checkbox" checked={formC.autorizado} onChange={e=>{ setFormC({...formC,autorizado:e.target.checked}); setFaltantes(f=>({...f,cAut:false})); }} /> Autoriza uso de datos <span className="req">*</span></label></div>
                <div className="field d"><label>Soporte de autorización <span className="req">*</span></label><input className={faltantes.cSoporte ? 'campo-invalido' : ''} value={formC.soporte} onChange={e=>{ setFormC({...formC,soporte:e.target.value}); setFaltantes(f=>({...f,cSoporte:false})); }} placeholder="Ej. Correo de autorización..." /></div>
              </div>
              <div className={"error-forma"+(err && !tabCom ? ' show':'')}>{!tabCom && err}</div>
              <button className="btn secundario mini" type="submit">Guardar contacto</button>
            </form>
          )}
        </div>

        <div className="card">
          <div className="titulo-bloque"><h2>Comunicaciones</h2>{puede(sesion,'registrar') && <button className="btn secundario mini" onClick={()=>{setTabCom(v=>!v); setErr('');}}>+ Registrar</button>}</div>
          {tabCom && (
            <form onSubmit={guardarCom} style={{ marginBottom: 14 }}>
              <div className="form-grid">
                <div className="field"><label>Tipo</label><select value={formCom.tipo} onChange={e=>setFormCom({...formCom,tipo:e.target.value})}>{TIPOS_COM.map(s=><option key={s}>{s}</option>)}</select></div>
                <div className="field"><label>Medio</label><select value={formCom.medio} onChange={e=>setFormCom({...formCom,medio:e.target.value})}>{MEDIOS.map(s=><option key={s}>{s}</option>)}</select></div>
                <div className="field"><label>Fecha</label><input type="date" value={formCom.fecha} onChange={e=>setFormCom({...formCom,fecha:e.target.value})} /></div>
                <div className="field d"><label>Resumen <span className="req">*</span></label><textarea rows="2" className={faltantes.resumen ? 'campo-invalido' : ''} value={formCom.resumen} onChange={e=>{ setFormCom({...formCom,resumen:e.target.value}); setFaltantes(f=>({...f,resumen:false})); }} /></div>
              </div>
              <div className={"error-forma"+(err && tabCom ? ' show':'')}>{tabCom && err}</div>
              <button className="btn secundario mini" type="submit">Guardar comunicación</button>
            </form>
          )}
          {comunicaciones.length === 0 ? <div className="empty">Sin comunicaciones registradas.</div> : (
            <ul className="tl">{comunicaciones.map(c => <li key={c.id} ref={el => { rowRefs.current[`m-${c.id}`] = el; }} className={resaltado === `m-${c.id}` ? 'fila-nueva' : ''} style={resaltado === `m-${c.id}` ? { padding: '8px', borderRadius: 8 } : undefined}><div><b>{c.tipo}</b> · {c.medio} · <span className="muted">{fmtFecha(c.fecha)}</span></div><div className="small">{c.resumen}</div><div className="meta">Por {c.usuario}</div></li>)}</ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Oportunidades</h2></div>
        {opps.length === 0 ? <div className="empty">Esta empresa no tiene oportunidades.</div> : (
          <div className="table-wrap"><table><thead><tr><th>Ref.</th><th>Necesidad</th><th>Estado</th><th>Responsable</th></tr></thead>
            <tbody>{opps.map(o => <tr key={o.id}><td><Link className="accion-link" to={`/oportunidad/${o.id}`}>{o.ref}</Link></td><td>{o.necesidad}</td><td><span className={`b ${o.estado==='Ganada'?'b-verde':o.estado==='Perdida'?'b-rojo':o.estado==='En cotización'?'b-violeta':o.estado==='En seguimiento'?'b-ambar':'b-azul'}`}>{o.estado}</span></td><td>{o.responsable}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
