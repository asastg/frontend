import mongoose from 'mongoose';

const archivoSchema = new mongoose.Schema({ nombre: String, sizeKb: Number }, { _id: false });

const schema = new mongoose.Schema({
  oppId: { type: mongoose.Schema.Types.ObjectId, ref: 'Oportunidad', required: true },
  referencia: { type: String, required: true },
  version: { type: Number, required: true },
  fecha: String,
  archivo: archivoSchema,
  vigente: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Cotizacion', schema);
