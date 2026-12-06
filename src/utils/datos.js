export const KEY = 'proastec_h2_v1';

export const SECTORES = ['Eléctrico', 'Construcción', 'Autopartista', 'Otro'];
export const PRODUCTOS = ['Gabinetes', 'Electroductos', 'Estructuras metálicas', 'Correas', 'Bastidores', 'Anillos y bridas', 'Tolvas', 'Captapolvo', 'Piezas según plano'];
export const FUENTES = ['Referido', 'Página web', 'LinkedIn', 'Ferias y eventos', 'Visita presencial', 'Otro'];
export const MEDIOS = ['Correo electrónico', 'Teléfono', 'WhatsApp', 'Presencial'];
export const TIPOS_COM = ['Intento de contacto', 'Respuesta recibida'];
export const ORIGENES = ['Prospección activa', 'Solicitud entrante', 'Referido'];
export const ESTADOS_OPP = ['Nueva', 'En cotización', 'En seguimiento'];
export const MOTIVOS_PERDIDA = ['Precio', 'Tiempo de entrega', 'Alcance', 'Sin respuesta', 'Otro'];
export const ESTADOS_CLIENTE = ['Pendiente de contactar', 'Contactado', 'Interesado'];

export const ROLES = {
  asistente: { nombre: 'Asistente comercial', permisos: ['registrar'] },
  gerente_general: { nombre: 'Gerente General', permisos: ['registrar', 'cotizar', 'configurar', 'eliminar'] },
  gerente_comercial: { nombre: 'Gerente comercial y administrativo', permisos: ['registrar', 'cotizar', 'eliminar'] },
  admin: { nombre: 'Administrador técnico', permisos: ['configurar'] },
  consulta: { nombre: 'Consulta (solo lectura)', permisos: [] }
};

export const ROL_NOMBRE = Object.fromEntries(Object.entries(ROLES).map(([k, v]) => [k, v.nombre]));
export const puede = (sesion, perm) => !!(sesion && ROLES[sesion.rol] && ROLES[sesion.rol].permisos.includes(perm));

export const hoyISO = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export const fmtFecha = (iso) => {
  if (!iso) return '—';
  const p = String(iso).slice(0, 10).split('-');
  if (p.length !== 3) return iso;
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return Number(p[2]) + ' ' + meses[Number(p[1]) - 1] + ' ' + p[0];
};
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const esVencida = (iso) => !!iso && String(iso) < hoyISO();
export const iniciales = (nombre) => String(nombre || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
export const nuevaId = (arr) => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;

const dateLocalISO = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

export function seed() {
  const t = (n) => dateLocalISO(n);
  return {
    empresas: [
      { id: 1, nombre: 'Industrias Volta S.A.S.', nit: '901.234.567-1', sector: 'Eléctrico', ubicacion: 'Bogotá D.C.', fuente: 'Ferias y eventos', productos: ['Gabinetes', 'Electroductos'], estado: 'Interesado', createdAt: t(-30) },
      { id: 2, nombre: 'Constructora Andes Ltda.', nit: '830.099.888-2', sector: 'Construcción', ubicacion: 'Medellín', fuente: 'Referido', productos: ['Estructuras metálicas', 'Correas'], estado: 'Interesado', createdAt: t(-25) },
      { id: 3, nombre: 'TransportCom Ltda.', nit: '900.555.111-0', sector: 'Eléctrico', ubicacion: 'Cali', fuente: 'LinkedIn', productos: ['Anillos y bridas'], estado: 'Pendiente de contactar', createdAt: t(-18) },
      { id: 4, nombre: 'Metrálicos Zona Norte', nit: '901.888.222-9', sector: 'Autopartista', ubicacion: 'Bogotá D.C.', fuente: 'Página web', productos: ['Piezas según plano'], estado: 'Contactado', createdAt: t(-10) }
    ],
    contactos: [
      { id: 1, empresaId: 1, nombre: 'Luis Perdomo', cargo: 'Jefe de compras', correo: 'compras@voltasa.co', telefono: '(601) 555 0101', autorizado: true, soporte: 'Correo de autorización del 12/09/2026' },
      { id: 2, empresaId: 2, nombre: 'Ana Torres', cargo: 'Ingeniera de obra', correo: 'atorres@andes.co', telefono: '(604) 555 0202', autorizado: true, soporte: 'Acta de reunión del 20/09/2026' },
      { id: 3, empresaId: 3, nombre: 'Roberto Salas', cargo: 'Gerente', correo: 'rsalas@transportcom.co', telefono: '(602) 555 0303', autorizado: false, soporte: '' },
      { id: 4, empresaId: 4, nombre: 'Camila Rojas', cargo: 'Asistente comercial', correo: '', telefono: '(601) 555 0404', autorizado: true, soporte: 'Registro telefónico del 02/10/2026' }
    ],
    comunicaciones: [
      { id: 1, empresaId: 4, oppId: 101, fecha: t(-6), medio: 'Correo electrónico', tipo: 'Intento de contacto', resumen: 'Primer correo de presentación a Camila Rojas con portafolio de lámina y tubería.', usuario: 'Daniela Gómez' },
      { id: 2, empresaId: 4, oppId: 101, fecha: t(-4), medio: 'Correo electrónico', tipo: 'Respuesta recibida', resumen: 'Camila responde: necesitan gabinete para un tablero de control. Solicita visita.', usuario: 'Daniela Gómez' },
      { id: 3, empresaId: 1, oppId: 102, fecha: t(-8), medio: 'Teléfono', tipo: 'Intento de contacto', resumen: 'Llamada para confirmar requerimiento de gabinetes eléctricos.', usuario: 'Daniela Gómez' },
      { id: 4, empresaId: 2, oppId: 103, fecha: t(-15), medio: 'Presencial', tipo: 'Intento de contacto', resumen: 'Visita a obra con Ana Torres para levantar datos de la correa.', usuario: 'Carlos Mendoza' },
      { id: 5, empresaId: 3, oppId: null, fecha: t(-20), medio: 'Correo electrónico', tipo: 'Intento de contacto', resumen: 'Interés declarado en campaña de LinkedIn. Contacto pendiente de autorización (no se contactó).', usuario: 'Daniela Gómez' }
    ],
    oportunidades: [
      { id: 101, ref: 'OPP-101', empresaId: 4, necesidad: 'Gabinete metálico para tablero de control (plano adjunto por correo).', producto: 'Gabinetes', origen: 'Solicitud entrante', responsable: 'Daniela Gómez', estado: 'Nueva', proximaAccion: null, createdAt: t(-4), cierre: null, historial: [{ fecha: t(-4), usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }] },
      { id: 102, ref: 'OPP-102', empresaId: 1, necesidad: 'Reposición de gabinetes para subestación, bajo plano cliente.', producto: 'Gabinetes', origen: 'Prospección activa', responsable: 'Carlos Mendoza', estado: 'En cotización', proximaAccion: { texto: 'Llamar a Luis Perdomo para respuesta a versión 2.', fecha: t(-1) }, createdAt: t(-12), cierre: null, historial: [{ fecha: t(-12), usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }, { fecha: t(-8), usuario: 'Carlos Mendoza', detalle: 'Estado: Nueva → En cotización.' }] },
      { id: 103, ref: 'OPP-103', empresaId: 2, necesidad: 'Fabricación de correas de rebutida para obra civil.', producto: 'Correas', origen: 'Referido', responsable: 'Carlos Mendoza', estado: 'Ganada', proximaAccion: null, createdAt: t(-22), cierre: { resultado: 'Ganada', refPedido: 'PED-2201', motivo: '', evidencia: 'Correo de confirmación del pedido.', fecha: t(-13), usuario: 'Carlos Mendoza' }, historial: [{ fecha: t(-22), usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }, { fecha: t(-13), usuario: 'Carlos Mendoza', detalle: 'Cierre: Ganada (pedido PED-2201).' }] },
      { id: 104, ref: 'OPP-104', empresaId: 1, necesidad: 'Bastidores para portes de red eléctrica.', producto: 'Bastidores', origen: 'Prospección activa', responsable: 'Daniela Gómez', estado: 'Perdida', proximaAccion: null, createdAt: t(-15), cierre: { resultado: 'Perdida', refPedido: '', motivo: 'El cliente eligió un proveedor con precio menor.', evidencia: '', fecha: t(-6), usuario: 'Carlos Mendoza' }, historial: [{ fecha: t(-15), usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }, { fecha: t(-6), usuario: 'Carlos Mendoza', detalle: 'Cierre: Perdida (precio del cliente).' }] }
    ],
    cotizaciones: [
      { id: 1, oppId: 102, referencia: 'COT-1052', version: 1, fecha: t(-8), archivo: { nombre: 'COT-1052_v1.pdf', sizeKb: 96 }, vigente: false },
      { id: 2, oppId: 102, referencia: 'COT-1052', version: 2, fecha: t(-3), archivo: { nombre: 'COT-1052_v2.pdf', sizeKb: 98 }, vigente: true },
      { id: 3, oppId: 103, referencia: 'COT-1043', version: 1, fecha: t(-18), archivo: { nombre: 'COT-1043_revA.docx', sizeKb: 120 }, vigente: true }
    ],
    tareas: [
      { id: 1, oppId: 102, actividad: 'Revisar respuesta del cliente a la versión 2 (COT-1052).', responsable: 'Daniela Gómez', fechaLimite: t(-2), estado: 'Pendiente', fechaReal: null },
      { id: 2, oppId: 101, actividad: 'Agendar visita a obra con Camila Rojas.', responsable: 'Daniela Gómez', fechaLimite: t(0), estado: 'Pendiente', fechaReal: null },
      { id: 3, oppId: 102, actividad: 'Enviar versión 2 de la cotización.', responsable: 'Carlos Mendoza', fechaLimite: t(-4), estado: 'Completada', fechaReal: t(-3) },
      { id: 4, oppId: 103, actividad: 'Confirmar recepción del pedido con el cliente.', responsable: 'Carlos Mendoza', fechaLimite: t(-13), estado: 'Completada', fechaReal: t(-13) }
    ],
    usuarios: [
      { id: 1, nombre: 'Daniela Gómez', rol: 'asistente' },
      { id: 2, nombre: 'Carlos Mendoza', rol: 'gerente_general' },
      { id: 3, nombre: 'Laura Restrepo', rol: 'gerente_comercial' },
      { id: 4, nombre: 'Juan Ruiz', rol: 'admin' },
      { id: 5, nombre: 'Pedro Pardo', rol: 'asistente' },
      { id: 6, nombre: 'Marcela Torres', rol: 'consulta' }
    ],
    sesion: null
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (v && v.empresas && v.usuarios) return v;
    }
  } catch { /* reset */ }
  const db = seed();
  localStorage.setItem(KEY, JSON.stringify(db));
  return db;
}
export function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore */ } }
export function resetDB() { localStorage.removeItem(KEY); return load(); }
