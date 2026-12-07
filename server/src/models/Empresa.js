import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  nombre: { type: String, required: true },
  nit: String,
  sector: String,
  ubicacion: String,
  fuente: String,
  productos: [String],
  estado: { type: String, default: 'Pendiente de contactar' },
  createdAt: String,
}, { timestamps: true });

export default mongoose.model('Empresa', schema);
