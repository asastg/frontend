import { Router } from 'express';
import Tarea from '../models/Tarea.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

const r = Router();

r.get('/', asyncHandler(async (_req, res) => {
  const items = await Tarea.find().sort({ fechaLimite: 1 });
  res.json(items);
}));

r.post('/', asyncHandler(async (req, res) => {
  const item = await Tarea.create(req.body);
  res.status(201).json(item);
}));

r.put('/:id', asyncHandler(async (req, res) => {
  const item = await Tarea.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(item);
}));

export default r;
