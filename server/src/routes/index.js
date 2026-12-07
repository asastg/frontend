import { Router } from 'express';
import empresasRouter from './empresas.js';
import contactosRouter from './contactos.js';
import comunicacionesRouter from './comunicaciones.js';
import oportunidadesRouter from './oportunidades.js';
import cotizacionesRouter from './cotizaciones.js';
import tareasRouter from './tareas.js';
import usuariosRouter from './usuarios.js';
import seedRouter from './seed.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ message: 'API PROASTEC' });
});

router.use('/empresas', empresasRouter);
router.use('/contactos', contactosRouter);
router.use('/comunicaciones', comunicacionesRouter);
router.use('/oportunidades', oportunidadesRouter);
router.use('/cotizaciones', cotizacionesRouter);
router.use('/tareas', tareasRouter);
router.use('/usuarios', usuariosRouter);
router.use('/seed', seedRouter);

export default router;
