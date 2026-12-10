import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { oportunidadesService } from '../services/api'
import { ESTADOS_OPP, ORIGENES, PRODUCTOS, puede, hoyISO, fmtFecha, esVencida } from '../utils/datos'

export default function Oportunidades() {
  const { db, refreshDb, sesion, notify } = useStore();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [fEstado, setFEstado] = useState('');
  const [fResp, setFResp] = useState('');
  const [open, setOpen] = useState(sp.get('nuevo') === '1');
  const [err, setErr] = useState('');
  const [faltantes, setFaltantes] = useState({});
  const [form, setForm] = useState({ empresaId: '', necesidad: '', producto: PRODUCTOS[0], origen: '', responsable: sesion?.nombre || '', pp: '', ppFecha: hoyISO() });

  const lista = useMemo(() => db.oportunidades
    .filter(o => (!fEstado || o.estado === fEstado) && (!fResp || o.responsable === fResp))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [db.oportunidades, fEstado, fResp]);

  const guardar = async (e) => {
    e.preventDefault();
    const empresaId = form.empresaId;
    const necesidad = form.necesidad.trim();
    const pp = form.pp.trim();
    const f = {};
    if (!empresaId) f.empresaId = true;
    if (necesidad.length < 5) f.necesidad = true;
    if (!form.origen) f.origen = true;
    if (!form.responsable) f.responsable = true;
    if (!pp) f.pp = true;
    if (!form.ppFecha) f.ppFecha = true;
    setFaltantes(f);
    if (Object.keys(f).length) { setErr('Completa los campos obligatorios para continuar.'); return; }
    
    try {
      const nueva = await oportunidadesService.create({
        empresaId,
        necesidad,
        producto: form.producto,
        origen: form.origen,
        responsable: form.responsable,
        estado: 'Nueva',
        proximaAccion: { texto: pp, fecha: form.ppFecha },
        createdAt: hoyISO(),
        historial: [{ fecha: hoyISO(), usuario: sesion.nombre, detalle: 'Creación de oportunidad.' }]
      });
      await refreshDb();
      setOpen(false); setErr('');
      setForm({ empresaId: '', necesidad: '', producto: PRODUCTOS[0], origen: '', responsable: sesion?.nombre || '', pp: '', ppFecha: hoyISO() });
      if (sp.get('nuevo')) setSp({});
      notify(`Oportunidad ${nueva.ref || ''} creada.`);
      nav(`/oportunidad/${nueva._id || nueva.id}`);
    } catch (error) {
      console.error(error);
      setErr(error.response?.data?.error || 'Error al registrar oportunidad en el servidor.');
    }
  };

  const badgeEstado = (estado) => {
    const map = { 'Nueva': 'b-azul', 'En cotización': 'b-violeta', 'En seguimiento': 'b-ambar', 'Ganada': 'b-verde', 'Perdida': 'b-rojo' };
    return <span className={`b ${map[estado] || 'b-gris'}`}>{estado}</span>;
  };

  return (
    <>
      <h1>Oportunidades</h1>
      <p className="small muted">Registra oportunidades con su necesidad, origen, responsable y estado. Toda oportunidad abierta exige responsable y próxima acción.</p>
      <div className="card">
        <div className="barra-filtros">
          <div className="field"><label>Estado</label><select value={fEstado} onChange={e => setFEstado(e.target.value)}><option value="">Todos</option>{ESTADOS_OPP.map(s => <option key={s}>{s}</option>)}<option>Ganada</option><option>Perdida</option></select></div>
          <div className="field"><label>Responsable</label><select value={fResp} onChange={e => setFResp(e.target.value)}><option value="">Todos</option>{db.usuarios.map(u => <option key={u.id}>{u.nombre}</option>)}</select></div>
          {puede(sesion, 'registrar') && <button className="btn secundario mini" onClick={() => { setErr(''); setFaltantes({}); setOpen(true); }}>+ Registrar oportunidad</button>}
        </div>
        {lista.length === 0 ? <div className="empty">No hay oportunidades que coincidan con los filtros.</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th scope="col">Ref.</th><th scope="col">Empresa</th><th scope="col">Estado</th><th scope="col" className="ocultar-movil">Responsable</th><th scope="col">Próxima acción</th></tr></thead>
            <tbody>
              {lista.map(o => {
                const oid = o._id || o.id;
                const emp = db.empresas.find(x => (x._id === o.empresaId || x.id === o.empresaId || x._id === o.empresaId?._id));
                const cerrada = o.estado === 'Ganada' || o.estado === 'Perdida';
                const vencida = !cerrada && o.proximaAccion && esVencida(o.proximaAccion.fecha);
                return (
                  <tr key={oid}>
                    <td><Link className="accion-link" to={`/oportunidad/${oid}`}>{o.ref}</Link></td>
                    <td>{emp?.nombre || '—'}</td>
                    <td>{badgeEstado(o.estado)}</td>
                    <td className="ocultar-movil">{o.responsable}</td>
                    <td className="small">
                      {cerrada ? <span>{badgeEstado(o.estado)} {o.cierre?.refPedido || o.cierre?.motivo || ''}</span>
                        : o.proximaAccion ? <><span className="pp-texto">{o.proximaAccion.texto}</span><div className="meta pp-fecha" style={vencida ? { color: 'var(--red)', fontWeight: 700 } : undefined}>{fmtFecha(o.proximaAccion.fecha)}{vencida ? ' · vencida' : ''}</div></>
                        : <span className="b b-ambar">Sin próxima acción</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </div>

      {open && (
        <div className="modal-bg show" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="m-head"><h2>Registrar oportunidad</h2><button className="m-x" onClick={() => { setOpen(false); setErr(''); setFaltantes({}); if (sp.get('nuevo')) setSp({}); }}>✕</button></div>
            <form onSubmit={guardar}>
              <div className="form-grid">
                <div className="field"><label>Cliente <span className="req">*</span></label><select className={faltantes.empresaId ? 'campo-invalido' : ''} value={form.empresaId} onChange={e => { setForm({ ...form, empresaId: e.target.value }); setFaltantes(f=>({...f,empresaId:false})); }}><option value="">Seleccione un cliente...</option>{db.empresas.map(e => <option key={e._id || e.id} value={e._id || e.id}>{e.nombre}</option>)}</select></div>
                <div className="field d"><label>Necesidad <span className="req">*</span></label><textarea className={faltantes.necesidad ? 'campo-invalido' : ''} value={form.necesidad} onChange={e => { setForm({ ...form, necesidad: e.target.value }); setFaltantes(f=>({...f,necesidad:false})); }} placeholder="¿Qué necesita el cliente? (referencia a pieza, plano o muestra)" /></div>
                <div className="field"><label>Producto de interés</label><select value={form.producto} onChange={e => setForm({ ...form, producto: e.target.value })}>{PRODUCTOS.map(p => <option key={p}>{p}</option>)}</select></div>
                <div className="field"><label>Origen <span className="req">*</span></label><select className={faltantes.origen ? 'campo-invalido' : ''} value={form.origen} onChange={e => { setForm({ ...form, origen: e.target.value }); setFaltantes(f=>({...f,origen:false})); }}><option value="">Seleccione...</option>{ORIGENES.map(o => <option key={o}>{o}</option>)}</select></div>
                <div className="field"><label>Responsable <span className="req">*</span></label><select className={faltantes.responsable ? 'campo-invalido' : ''} value={form.responsable} onChange={e => { setForm({ ...form, responsable: e.target.value }); setFaltantes(f=>({...f,responsable:false})); }}>{db.usuarios.map(u => <option key={u._id || u.id} value={u.nombre}>{u.nombre}</option>)}</select></div>
                <div className="field d"><label>Próxima acción <span className="req">*</span></label>
                  <div className="form-grid" style={{ gap: 8, gridTemplateColumns: '2fr 1fr' }}>
                    <input type="text" className={faltantes.pp ? 'campo-invalido' : ''} value={form.pp} onChange={e => { setForm({ ...form, pp: e.target.value }); setFaltantes(f=>({...f,pp:false})); }} placeholder="p. ej. Llamar para confirmar requerimiento" />
                    <input type="date" className={faltantes.ppFecha ? 'campo-invalido' : ''} value={form.ppFecha} onChange={e => { setForm({ ...form, ppFecha: e.target.value }); setFaltantes(f=>({...f,ppFecha:false})); }} />
                  </div>
                </div>
              </div>
              <div className={"error-forma" + (err ? ' show' : '')}>{err}</div>
              <div className="m-pie"><button type="button" className="btn secundario" onClick={() => { setOpen(false); setErr(''); setFaltantes({}); if (sp.get('nuevo')) setSp({}); }}>Cancelar</button><button className="btn" type="submit">Registrar oportunidad</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
