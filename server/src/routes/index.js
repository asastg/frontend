import { Router } from 'express';

const router = Router();

// TODO: montar rutas reales (auth, empresas, oportunidades, tareas, usuarios)
// Ejemplo: router.use('/empresas', empresasRouter);

router.get('/', (_req, res) => {
  res.json({ message: 'API PROASTEC. Rutas de negocio pendientes de conectar.' });
});

export default router;
