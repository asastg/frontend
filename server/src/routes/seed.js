import { Router } from 'express';
import Empresa from '../models/Empresa.js';
import Contacto from '../models/Contacto.js';
import Comunicacion from '../models/Comunicacion.js';
import Oportunidad from '../models/Oportunidad.js';
import Cotizacion from '../models/Cotizacion.js';
import Tarea from '../models/Tarea.js';
import Usuario from '../models/Usuario.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

const r = Router();

r.post('/', asyncHandler(async (_req, res) => {
  const count = await Empresa.countDocuments();
  if (count > 0) return res.status(400).json({ error: 'La base ya tiene datos. Borra la colección o usa una base vacía.' });

  const usuarios = await Usuario.insertMany([
    { nombre: 'Daniela Gómez', rol: 'asistente' },
    { nombre: 'Carlos Mendoza', rol: 'gerente_general' },
    { nombre: 'Laura Restrepo', rol: 'gerente_comercial' },
    { nombre: 'Juan Ruiz', rol: 'admin' },
    { nombre: 'Pedro Pardo', rol: 'asistente' },
    { nombre: 'Marcela Torres', rol: 'consulta' },
  ]);

  const empresas = await Empresa.insertMany([
    { nombre: 'Industrias Volta S.A.S.', nit: '901.234.567-1', sector: 'Eléctrico', ubicacion: 'Bogotá D.C.', fuente: 'Ferias y eventos', productos: ['Gabinetes', 'Electroductos'], estado: 'Interesado', createdAt: '2026-11-06' },
    { nombre: 'Constructora Andes Ltda.', nit: '830.099.888-2', sector: 'Construcción', ubicacion: 'Medellín', fuente: 'Referido', productos: ['Estructuras metálicas', 'Correas'], estado: 'Interesado', createdAt: '2026-11-11' },
    { nombre: 'TransportCom Ltda.', nit: '900.555.111-0', sector: 'Eléctrico', ubicacion: 'Cali', fuente: 'LinkedIn', productos: ['Anillos y bridas'], estado: 'Pendiente de contactar', createdAt: '2026-11-18' },
    { nombre: 'Metrálicos Zona Norte', nit: '901.888.222-9', sector: 'Autopartista', ubicacion: 'Bogotá D.C.', fuente: 'Página web', productos: ['Piezas según plano'], estado: 'Contactado', createdAt: '2026-11-26' },
  ]);

  await Contacto.insertMany([
    { empresaId: empresas[0]._id, nombre: 'Luis Perdomo', cargo: 'Jefe de compras', correo: 'compras@voltasa.co', telefono: '(601) 555 0101', autorizado: true, soporte: 'Correo de autorización del 12/09/2026' },
    { empresaId: empresas[1]._id, nombre: 'Ana Torres', cargo: 'Ingeniera de obra', correo: 'atorres@andes.co', telefono: '(604) 555 0202', autorizado: true, soporte: 'Acta de reunión del 20/09/2026' },
    { empresaId: empresas[2]._id, nombre: 'Roberto Salas', cargo: 'Gerente', correo: 'rsalas@transportcom.co', telefono: '(602) 555 0303', autorizado: false, soporte: '' },
    { empresaId: empresas[3]._id, nombre: 'Camila Rojas', cargo: 'Asistente comercial', correo: '', telefono: '(601) 555 0404', autorizado: true, soporte: 'Registro telefónico del 02/10/2026' },
  ]);

  const opps = await Oportunidad.insertMany([
    { ref: 'OPP-101', empresaId: empresas[3]._id, necesidad: 'Gabinete metálico para tablero de control (plano adjunto por correo).', producto: 'Gabinetes', origen: 'Solicitud entrante', responsable: 'Daniela Gómez', estado: 'Nueva', proximaAccion: null, createdAt: '2026-12-02', cierre: null, historial: [{ fecha: '2026-12-02', usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }] },
    { ref: 'OPP-102', empresaId: empresas[0]._id, necesidad: 'Reposición de gabinetes para subestación, bajo plano cliente.', producto: 'Gabinetes', origen: 'Prospección activa', responsable: 'Carlos Mendoza', estado: 'En cotización', proximaAccion: { texto: 'Llamar a Luis Perdomo para respuesta a versión 2.', fecha: '2026-12-05' }, createdAt: '2026-11-24', cierre: null, historial: [{ fecha: '2026-11-24', usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }, { fecha: '2026-11-28', usuario: 'Carlos Mendoza', detalle: 'Estado: Nueva → En cotización.' }] },
    { ref: 'OPP-103', empresaId: empresas[1]._id, necesidad: 'Fabricación de correas de rebutida para obra civil.', producto: 'Correas', origen: 'Referido', responsable: 'Carlos Mendoza', estado: 'Ganada', proximaAccion: null, createdAt: '2026-11-14', cierre: { resultado: 'Ganada', refPedido: 'PED-2201', motivo: '', evidencia: 'Correo de confirmación del pedido.', fecha: '2026-11-23', usuario: 'Carlos Mendoza' }, historial: [{ fecha: '2026-11-14', usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }, { fecha: '2026-11-23', usuario: 'Carlos Mendoza', detalle: 'Cierre: Ganada (pedido PED-2201).' }] },
    { ref: 'OPP-104', empresaId: empresas[0]._id, necesidad: 'Bastidores para portes de red eléctrica.', producto: 'Bastidores', origen: 'Prospección activa', responsable: 'Daniela Gómez', estado: 'Perdida', proximaAccion: null, createdAt: '2026-11-21', cierre: { resultado: 'Perdida', refPedido: '', motivo: 'Precio menor de un competidor', evidencia: '', fecha: '2026-11-30', usuario: 'Carlos Mendoza' }, historial: [{ fecha: '2026-11-21', usuario: 'Daniela Gómez', detalle: 'Creación de oportunidad.' }, { fecha: '2026-11-30', usuario: 'Carlos Mendoza', detalle: 'Cierre: Perdida (precio).' }] },
  ]);

  await Comunicacion.insertMany([
    { empresaId: empresas[3]._id, oppId: opps[0]._id, fecha: '2026-11-30', medio: 'Correo electrónico', tipo: 'Intento de contacto', resumen: 'Primer correo de presentación a Camila Rojas con portafolio de lámina y tubería.', usuario: 'Daniela Gómez' },
    { empresaId: empresas[3]._id, oppId: opps[0]._id, fecha: '2026-12-02', medio: 'Correo electrónico', tipo: 'Respuesta recibida', resumen: 'Camila responde: necesitan gabinete para un tablero de control. Solicita visita.', usuario: 'Daniela Gómez' },
    { empresaId: empresas[0]._id, oppId: opps[1]._id, fecha: '2026-11-28', medio: 'Teléfono', tipo: 'Intento de contacto', resumen: 'Llamada para confirmar requerimiento de gabinetes eléctricos.', usuario: 'Daniela Gómez' },
  ]);

  await Cotizacion.insertMany([
    { oppId: opps[1]._id, referencia: 'COT-1052', version: 1, fecha: '2026-11-28', archivo: { nombre: 'COT-1052_v1.pdf', sizeKb: 96 }, vigente: false },
    { oppId: opps[1]._id, referencia: 'COT-1052', version: 2, fecha: '2026-12-03', archivo: { nombre: 'COT-1052_v2.pdf', sizeKb: 98 }, vigente: true },
    { oppId: opps[2]._id, referencia: 'COT-1043', version: 1, fecha: '2026-11-18', archivo: { nombre: 'COT-1043_revA.docx', sizeKb: 120 }, vigente: true },
  ]);

  await Tarea.insertMany([
    { oppId: opps[1]._id, actividad: 'Revisar respuesta del cliente a la versión 2 (COT-1052).', responsable: 'Daniela Gómez', fechaLimite: '2026-12-04', estado: 'Pendiente', fechaReal: null },
    { oppId: opps[0]._id, actividad: 'Agendar visita a obra con Camila Rojas.', responsable: 'Daniela Gómez', fechaLimite: '2026-12-06', estado: 'Pendiente', fechaReal: null },
    { oppId: opps[1]._id, actividad: 'Enviar versión 2 de la cotización.', responsable: 'Carlos Mendoza', fechaLimite: '2026-12-02', estado: 'Completada', fechaReal: '2026-12-03' },
  ]);

  res.json({ ok: true, mensaje: 'Datos de demostración cargados.', usuarios: usuarios.length, empresas: empresas.length, oportunidades: opps.length });
}));

export default r;
