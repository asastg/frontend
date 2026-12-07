import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  oppId: { type: mongoose.Schema.Types.ObjectId, ref: 'Oportunidad', required: true },
  actividad: { type: String, required: true },
  responsable: String,
  fechaLimite: String,
  estado: { type: String, default: 'Pendiente' },
  fechaReal: { type: String, default: null },
}, { timestamps: true });

export default mongoose.model('Tarea', schema);
