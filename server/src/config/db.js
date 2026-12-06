import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) {
    console.warn('[db] MONGODB_URI no configurada. El servidor arranca sin conexión a MongoDB.');
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log('[db] Conectado a MongoDB');
  } catch (err) {
    console.error('[db] Error conectando a MongoDB:', err.message);
    console.warn('[db] El servidor sigue arriba, pero las rutas /api que usen DB fallarán hasta configurar MONGODB_URI.');
  }
}
