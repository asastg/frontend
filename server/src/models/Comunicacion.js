import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  empresaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Empresa', required: true },
  oppId: { type: mongoose.Schema.Types.ObjectId, ref: 'Oportunidad', default: null },
  fecha: String,
  medio: String,
  tipo: String,
  resumen: { type: String, required: true },
  usuario: String,
}, { timestamps: true });

export default mongoose.model('Comunicacion', schema);
