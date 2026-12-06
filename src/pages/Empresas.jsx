import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { SECTORES, PRODUCTOS, ESTADOS_CLIENTE, puede, nuevaId, hoyISO } from '../utils/datos'

export default function Empresas() {
  const { db, update, sesion, notify } = useStore();
  const [sp, setSp] = useSearchParams();
  const [sec, setSec] = useState('');
  const [prod, setProd] = useState('');
  const [est, setEst] = useState('');
  const [txt, setTxt] = useState('');
  const [open, setOpen] = useState(sp.get('nuevo') === '1');
  const [form, setForm] = useState({ nombre: '', nit: '', sector: SECTORES[0], ubicacion: '', fuente: 'Referido', estado: 'Pendiente de contactar', productos: [] });
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});
  const [resaltado, setResaltado] = useState(null);
  const rowRefs = useRef({});

  const lista = useMemo(() => db.empresas
    .filter(e =>
      (!sec || e.sector === sec) && (!prod || (e.productos || []).includes(prod)) && (!est || (e.estado || 'Pendiente de contactar') === est) &&
      (!txt || (e.nombre + ' ' + (e.nit || '')).toLowerCase().includes(txt.toLowerCase().trim()))
    )
    .sort((a, b) => (b.id || 0) - (a.id || 0)),
  [db.empresas, sec, prod, est, txt]);

  useEffect(() => {
    if (!resaltado) return;
    const el = rowRefs.current[resaltado];
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    const t = setTimeout(() => setResaltado(null), 2600);
    return () => clearTimeout(t);
  }, [resaltado, lista.length]);

  const toggleProd = (p) => setForm(f => ({ ...f, productos: f.productos.includes(p) ? f.productos.filter(x => x !== p) : [...f.productos, p] }));

  const guardar = (e) => {
    e.preventDefault();
    const nombre = form.nombre.trim();
    const f = {};
    if (nombre.length < 3) f.nombre = true;
    if (!form.sector) f.sector = true;
    if (!form.fuente) f.fuente = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    if (form.nit && db.empresas.some(x => (x.nit || '').toLowerCase() === form.nit.trim().toLowerCase())) { setErr('El NIT ya está registrado. Verifica la información.'); return; }
    const id = nuevaId(db.empresas);
    update(d => { d.empresas.push({ id, ...form, nombre, nit: form.nit.trim(), ubicacion: form.ubicacion.trim(), createdAt: hoyISO() }); });
    setOpen(false); setErr(''); setFaltantes({}); setForm({ nombre: '', nit: '', sector: SECTORES[0], ubicacion: '', fuente: 'Referido', estado: 'Pendiente de contactar', productos: [] });
    setSec(''); setProd(''); setEst(''); setTxt('');
    if (sp.get('nuevo')) setSp({});
    setResaltado(id);
    notify('Cliente potencial registrado correctamente.');
  };

  const countOpps = (id) => db.oportunidades.filter(o => o.empresaId === id).length;

  return (
    <>
      <h1>Clientes potenciales</h1>
      <p className="small muted">Empresas que podrían comprar nuestros productos</p>
      <div className="card">
        <div className="barra-filtros">
          <div className="field"><label>Sector</label><select value={sec} onChange={e => setSec(e.target.value)}><option value="">Todos</option>{SECTORES.map(s => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>Producto</label><select value={prod} onChange={e => setProd(e.target.value)}><option value="">Todos</option>{PRODUCTOS.map(s => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>Estado</label><select value={est} onChange={e => setEst(e.target.value)}><option value="">Todos</option>{ESTADOS_CLIENTE.map(s => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>Buscar nombre o NIT</label><input type="search" value={txt} onChange={e => setTxt(e.target.value)} placeholder="p. ej. volta" /></div>
          {puede(sesion, 'registrar') && <button className="btn secundario mini" onClick={() => { setErr(''); setFaltantes({}); setOpen(true); }}>+ Nuevo cliente</button>}
        </div>
        {lista.length === 0 ? <div className="empty">No hay clientes con esos filtros.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th scope="col">Empresa</th><th scope="col">Estado</th><th scope="col" className="ocultar-movil">Sector</th><th scope="col" className="ocultar-movil">Ubicación</th><th scope="col">Fuente</th><th scope="col">Oportunidades</th></tr></thead>
            <tbody>
              {lista.map(e => (
                <tr key={e.id} ref={el => { rowRefs.current[e.id] = el; }} className={resaltado === e.id ? 'fila-nueva' : ''}>
                  <td><Link className="accion-link" to={`/empresa/${e.id}`}>{e.nombre}</Link><div className="meta">NIT {e.nit || 'no registrado'}</div></td>
                  <td><span className={`b ${e.estado === 'Interesado' ? 'b-verde' : e.estado === 'Contactado' ? 'b-ambar' : 'b-gris'}`}>{e.estado || 'Pendiente de contactar'}</span></td>
                  <td className="ocultar-movil">{e.sector}</td>
                  <td className="ocultar-movil">{e.ubicacion || '—'}</td>
                  <td>{e.fuente}</td>
                  <td>{countOpps(e.id)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>

      {open && (
        <div className="modal-bg show" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="m-head"><h2>Nuevo cliente</h2><button className="m-x" onClick={() => { setOpen(false); setErr(''); setFaltantes({}); if (sp.get('nuevo')) setSp({}); }}>✕</button></div>
            <form onSubmit={guardar}>
              <div className="form-grid">
                <div className="field"><label>Nombre <span className="req">*</span></label><input className={faltantes.nombre ? 'campo-invalido' : ''} value={form.nombre} onChange={e => { setForm({ ...form, nombre: e.target.value }); setFaltantes(f=>({...f,nombre:false})); }} placeholder="p. ej. Eléctricos Andinos S.A.S." /></div>
                <div className="field"><label>NIT</label><input value={form.nit} onChange={e => setForm({ ...form, nit: e.target.value })} placeholder="901.xxx.xxx-x" /></div>
                <div className="field"><label>Sector <span className="req">*</span></label><select className={faltantes.sector ? 'campo-invalido' : ''} value={form.sector} onChange={e => { setForm({ ...form, sector: e.target.value }); setFaltantes(f=>({...f,sector:false})); }}>{SECTORES.map(s => <option key={s}>{s}</option>)}</select></div>
                <div className="field"><label>Ubicación</label><input value={form.ubicacion} onChange={e => setForm({ ...form, ubicacion: e.target.value })} placeholder="Ciudad" /></div>
                <div className="field"><label>Fuente del dato <span className="req">*</span></label><select className={faltantes.fuente ? 'campo-invalido' : ''} value={form.fuente} onChange={e => { setForm({ ...form, fuente: e.target.value }); setFaltantes(f=>({...f,fuente:false})); }}>{['Referido', 'Página web', 'LinkedIn', 'Ferias y eventos', 'Visita presencial', 'Otro'].map(s => <option key={s}>{s}</option>)}</select></div>
                <div className="field"><label>Estado comercial</label><select value={form.estado} onChange={e => setForm({ ...form, estado: e.target.value })}>{ESTADOS_CLIENTE.map(s => <option key={s}>{s}</option>)}</select></div>
                <div className="field d"><label>Productos de interés</label><div className="chips">{PRODUCTOS.map(p => <label key={p} className="chip-filtro"><input type="checkbox" checked={form.productos.includes(p)} onChange={() => toggleProd(p)} /> {p}</label>)}</div></div>
              </div>
              <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
              <div className="m-pie"><button type="button" className="btn secundario" onClick={() => { setOpen(false); setErr(''); setFaltantes({}); if (sp.get('nuevo')) setSp({}); }}>Cancelar</button><button className="btn" type="submit">Guardar cliente</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
