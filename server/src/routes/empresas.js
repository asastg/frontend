import { Router } from 'express';
import Empresa from '../models/Empresa.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

const r = Router();

r.get('/', asyncHandler(async (_req, res) => {
  const items = await Empresa.find().sort({ createdAt: -1 });
  res.json(items);
}));

r.post('/', asyncHandler(async (req, res) => {
  const item = await Empresa.create(req.body);
  res.status(201).json(item);
}));

r.put('/:id', asyncHandler(async (req, res) => {
  const item = await Empresa.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(item);
}));

r.delete('/:id', asyncHandler(async (req, res) => {
  await Empresa.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

export default r;
