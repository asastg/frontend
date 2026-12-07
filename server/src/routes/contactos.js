import { Router } from 'express';
import Contacto from '../models/Contacto.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
const r = Router();
r.get('/', asyncHandler(async (req, res) => { const q = req.query.empresaId ? { empresaId: req.query.empresaId } : {}; res.json(await Contacto.find(q).sort({ createdAt: -1 })); }));
r.post('/', asyncHandler(async (req, res) => { res.status(201).json(await Contacto.create(req.body)); }));
r.put('/:id', asyncHandler(async (req, res) => { res.json(await Contacto.findByIdAndUpdate(req.params.id, req.body, { new: true })); }));
r.delete('/:id', asyncHandler(async (req, res) => { await Contacto.findByIdAndDelete(req.params.id); res.status(204).end(); }));
export default r;
