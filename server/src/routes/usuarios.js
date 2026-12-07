import { Router } from 'express';
import Usuario from '../models/Usuario.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

const r = Router();

r.get('/', asyncHandler(async (_req, res) => {
  const items = await Usuario.find().sort({ nombre: 1 });
  res.json(items);
}));

r.post('/', asyncHandler(async (req, res) => {
  const item = await Usuario.create(req.body);
  res.status(201).json(item);
}));

r.put('/:id', asyncHandler(async (req, res) => {
  const item = await Usuario.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(item);
}));

r.delete('/:id', asyncHandler(async (req, res) => {
  await Usuario.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

export default r;
