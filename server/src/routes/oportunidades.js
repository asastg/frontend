import { Router } from 'express';
import Oportunidad from '../models/Oportunidad.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

const r = Router();

r.get('/', asyncHandler(async (_req, res) => {
  const items = await Oportunidad.find().sort({ createdAt: -1 });
  res.json(items);
}));

r.post('/', asyncHandler(async (req, res) => {
  const count = await Oportunidad.countDocuments();
  const body = { ...req.body };
  if (!body.ref) body.ref = `OPP-${100 + count + 1}`;
  const item = await Oportunidad.create(body);
  res.status(201).json(item);
}));

r.put('/:id', asyncHandler(async (req, res) => {
  const item = await Oportunidad.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(item);
}));

r.get('/:id', asyncHandler(async (req, res) => {
  const item = await Oportunidad.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'No encontrada' });
  res.json(item);
}));

export default r;
