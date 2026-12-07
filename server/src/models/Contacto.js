import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  empresaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Empresa', required: true },
  nombre: { type: String, required: true },
  cargo: String,
  correo: String,
  telefono: String,
  autorizado: { type: Boolean, default: false },
  soporte: String,
}, { timestamps: true });

export default mongoose.model('Contacto', schema);
