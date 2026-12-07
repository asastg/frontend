import mongoose from 'mongoose';

const proximaAccionSchema = new mongoose.Schema({ texto: String, fecha: String }, { _id: false });
const cierreSchema = new mongoose.Schema({
  resultado: String, refPedido: String, motivo: String, evidencia: String, fecha: String, usuario: String
}, { _id: false });
const historialSchema = new mongoose.Schema({ fecha: String, usuario: String, detalle: String }, { _id: false });

const schema = new mongoose.Schema({
  ref: String,
  empresaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Empresa', required: true },
  necesidad: { type: String, required: true },
  producto: String,
  origen: String,
  responsable: String,
  estado: { type: String, default: 'Nueva' },
  proximaAccion: { type: proximaAccionSchema, default: null },
  createdAt: String,
  cierre: { type: cierreSchema, default: null },
  historial: [historialSchema],
}, { timestamps: true });

export default mongoose.model('Oportunidad', schema);
