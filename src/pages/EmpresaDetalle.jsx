/* eslint-disable react-hooks/preserve-manual-memoization */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { contactosService, comunicacionesService, empresasService } from '../services/api'
import { MEDIOS, TIPOS_COM, puede, hoyISO, fmtFecha } from '../utils/datos'

export default function EmpresaDetalle() {
  const { id } = useParams();
  const { db, refreshDb, sesion, notify } = useStore();
  const nav = useNavigate();
  const e = db.empresas.find(x => String(x._id) === String(id) || String(x.id) === String(id));
  const [tabCom, setTabCom] = useState(false);
  const [formC, setFormC] = useState({ nombre: '', cargo: '', correo: '', telefono: '', autorizado: false, soporte: '' });
  const [formCom, setFormCom] = useState({ tipo: TIPOS_COM[0], medio: MEDIOS[0], fecha: hoyISO(), resumen: '' });
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});
  const [resaltado, setResaltado] = useState(null);
  const rowRefs = useRef({});

  const empresaId = e?._id || e?.id;
  const contactos = useMemo(() => db.contactos.filter(c => String(c.empresaId) === String(empresaId) || String(c.empresaId?._id) === String(empresaId)).sort((a,b)=>String(b._id||b.id).localeCompare(String(a._id||a.id))), [db.contactos, empresaId]);
  const comunicaciones = useMemo(() => db.comunicaciones.filter(c => String(c.empresaId) === String(empresaId) || String(c.empresaId?._id) === String(empresaId)).sort((a,b)=> (b.fecha||'').localeCompare(a.fecha|| '')), [db.comunicaciones, empresaId]);
  const opps = useMemo(() => db.oportunidades.filter(o => String(o.empresaId) === String(empresaId) || String(o.empresaId?._id) === String(empresaId)).sort((a,b)=>String(b._id||b.id).localeCompare(String(a._id||a.id))), [db.oportunidades, empresaId]);

  useEffect(() => {
    if (!resaltado) return;
    const el = rowRefs.current[resaltado];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t = setTimeout(() => setResaltado(null), 2600);
    return () => clearTimeout(t);
  }, [resaltado, contactos.length, comunicaciones.length]);

  if (!e) return <div className="card"><div className="empty">Cliente no encontrado. <Link to="/empresas">Volver</Link></div></div>;

  const guardarContacto = async (ev) => {
    ev.preventDefault();
    const f = {};
    if (!formC.nombre.trim()) f.cNombre = true;
    if (!formC.autorizado) f.cAut = true;
    if (!formC.soporte.trim()) f.cSoporte = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    try {
      const nuevo = await contactosService.create({
        empresaId,
        ...formC,
        nombre: formC.nombre.trim(),
        cargo: formC.cargo.trim(),
        correo: formC.correo.trim(),
        telefono: formC.telefono.trim(),
        soporte: formC.soporte.trim()
      });
      await refreshDb();
      setFormC({ nombre: '', cargo: '', correo: '', telefono: '', autorizado: false, soporte: '' }); setErr(''); setFaltantes({});
      const nid = nuevo._id || nuevo.id;
      setResaltado(`c-${nid}`);
      notify('Contacto guardado.');
    } catch (error) {
      console.error(error);
      setErr('Error al guardar contacto.');
    }
  };

  const guardarCom = async (ev) => {
    ev.preventDefault();
    const f = {};
    if (!formCom.resumen.trim()) f.resumen = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    try {
      const nueva = await comunicacionesService.create({
        empresaId,
        oppId: null,
        ...formCom,
        resumen: formCom.resumen.trim(),
        usuario: sesion.nombre
      });
      await refreshDb();
      setFormCom({ tipo: TIPOS_COM[0], medio: MEDIOS[0], fecha: hoyISO(), resumen: '' }); setTabCom(false); setErr(''); setFaltantes({});
      const nid = nueva._id || nueva.id;
      setResaltado(`m-${nid}`);
      notify('Comunicación registrada.');
    } catch (error) {
      console.error(error);
      setErr('Error al registrar comunicación.');
    }
  };

  const eliminar = async () => {
    if (!confirm(`Se eliminará ${e.nombre} y sus registros asociados. ¿Continuar?`)) return;
    try {
      await empresasService.remove(empresaId);
      await refreshDb();
      notify('Empresa eliminada.');
      nav('/empresas');
    } catch (error) {
      console.error(error);
      notify('Error al eliminar empresa.', 'error');
    }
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
              <tbody>{contactos.map(c => {
                const cid = c._id || c.id;
                return (
                  <tr key={cid} ref={el => { rowRefs.current[`c-${cid}`] = el; }} className={resaltado === `c-${cid}` ? 'fila-nueva' : ''}>
                    <td>{c.nombre}</td><td>{c.cargo || '—'}</td><td><div>{c.correo || '—'}</div><div className="meta">{c.telefono || ''}</div></td><td>{c.autorizado ? <span className="b b-verde">Autorizado</span> : <span className="b b-gris">No</span>}<div className="meta">{c.soporte}</div></td>
                  </tr>
                );
              })}</tbody>
            </table></div>
          )}
          {puede(sesion, 'registrar') && (
            <form onSubmit={guardarContacto} style={{ marginTop: 14 }}>
              <h3>Agregar contacto</h3>
              <div className="form-grid">
                <div className="field"><label>Nombre <span className="req">*</span></label><input className={faltantes.cNombre ? 'campo-invalido' : ''} value={formC.nombre} onChange={ev=>{ setFormC({...formC,nombre:ev.target.value}); setFaltantes(f=>({...f,cNombre:false})); }} /></div>
                <div className="field"><label>Cargo</label><input value={formC.cargo} onChange={ev=>setFormC({...formC,cargo:ev.target.value})} /></div>
                <div className="field"><label>Correo</label><input value={formC.correo} onChange={ev=>setFormC({...formC,correo:ev.target.value})} /></div>
                <div className="field"><label>Teléfono</label><input value={formC.telefono} onChange={ev=>setFormC({...formC,telefono:ev.target.value})} /></div>
                <div className="field d"><label style={faltantes.cAut ? { color: '#a63a3a', fontWeight: 700 } : undefined}><input type="checkbox" checked={formC.autorizado} onChange={ev=>{ setFormC({...formC,autorizado:ev.target.checked}); setFaltantes(f=>({...f,cAut:false})); }} /> Autoriza uso de datos <span className="req">*</span></label></div>
                <div className="field d"><label>Soporte de autorización <span className="req">*</span></label><input className={faltantes.cSoporte ? 'campo-invalido' : ''} value={formC.soporte} onChange={ev=>{ setFormC({...formC,soporte:ev.target.value}); setFaltantes(f=>({...f,cSoporte:false})); }} placeholder="Ej. Correo de autorización..." /></div>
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
                <div className="field"><label>Tipo</label><select value={formCom.tipo} onChange={ev=>setFormCom({...formCom,tipo:ev.target.value})}>{TIPOS_COM.map(s=><option key={s}>{s}</option>)}</select></div>
                <div className="field"><label>Medio</label><select value={formCom.medio} onChange={ev=>setFormCom({...formCom,medio:ev.target.value})}>{MEDIOS.map(s=><option key={s}>{s}</option>)}</select></div>
                <div className="field"><label>Fecha</label><input type="date" value={formCom.fecha} onChange={ev=>setFormCom({...formCom,fecha:ev.target.value})} /></div>
                <div className="field d"><label>Resumen <span className="req">*</span></label><textarea rows="2" className={faltantes.resumen ? 'campo-invalido' : ''} value={formCom.resumen} onChange={ev=>{ setFormCom({...formCom,resumen:ev.target.value}); setFaltantes(f=>({...f,resumen:false})); }} /></div>
              </div>
              <div className={"error-forma"+(err && tabCom ? ' show':'')}>{tabCom && err}</div>
              <button className="btn secundario mini" type="submit">Guardar comunicación</button>
            </form>
          )}
          {comunicaciones.length === 0 ? <div className="empty">Sin comunicaciones registradas.</div> : (
            <ul className="tl">{comunicaciones.map(c => {
              const cid = c._id || c.id;
              return (
                <li key={cid} ref={el => { rowRefs.current[`m-${cid}`] = el; }} className={resaltado === `m-${cid}` ? 'fila-nueva' : ''} style={resaltado === `m-${cid}` ? { padding: '8px', borderRadius: 8 } : undefined}>
                  <div><b>{c.tipo}</b> · {c.medio} · <span className="muted">{fmtFecha(c.fecha)}</span></div><div className="small">{c.resumen}</div><div className="meta">Por {c.usuario}</div>
                </li>
              );
            })}</ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="titulo-bloque"><h2>Oportunidades</h2></div>
        {opps.length === 0 ? <div className="empty">Esta empresa no tiene oportunidades.</div> : (
          <div className="table-wrap"><table><thead><tr><th>Ref.</th><th>Necesidad</th><th>Estado</th><th>Responsable</th></tr></thead>
            <tbody>{opps.map(o => {
              const oid = o._id || o.id;
              return (
                <tr key={oid}>
                  <td><Link className="accion-link" to={`/oportunidad/${oid}`}>{o.ref}</Link></td><td>{o.necesidad}</td><td><span className={`b ${o.estado==='Ganada'?'b-verde':o.estado==='Perdida'?'b-rojo':o.estado==='En cotización'?'b-violeta':o.estado==='En seguimiento'?'b-ambar':'b-azul'}`}>{o.estado}</span></td><td>{o.responsable}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
