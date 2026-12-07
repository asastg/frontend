import { Router } from 'express';
import Comunicacion from '../models/Comunicacion.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
const r = Router();
r.get('/', asyncHandler(async (req, res) => { const q = req.query.empresaId ? { empresaId: req.query.empresaId } : {}; res.json(await Comunicacion.find(q).sort({ fecha: -1, createdAt: -1 })); }));
r.post('/', asyncHandler(async (req, res) => { res.status(201).json(await Comunicacion.create(req.body)); }));
export default r;
