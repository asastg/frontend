import { Router } from 'express';
import Cotizacion from '../models/Cotizacion.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
const r = Router();
r.get('/', asyncHandler(async (req, res) => { const q = req.query.oppId ? { oppId: req.query.oppId } : {}; res.json(await Cotizacion.find(q).sort({ version: -1 })); }));
r.post('/', asyncHandler(async (req, res) => { res.status(201).json(await Cotizacion.create(req.body)); }));
r.put('/:id', asyncHandler(async (req, res) => { res.json(await Cotizacion.findByIdAndUpdate(req.params.id, req.body, { new: true })); }));
export default r;
