import * as technologyService from '../services/technology.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTechnologies = asyncHandler(async (req, res) => {
  const { vendor, parent, topLevel } = req.query;
  const technologies = await technologyService.getAllTechnologies({ vendor, parent, topLevel });
  res.json({ success: true, count: technologies.length, data: technologies });
});

export const getHierarchy = asyncHandler(async (req, res) => {
  const hierarchy = await technologyService.getHierarchy();
  res.json({ success: true, data: hierarchy });
});

export const createTechnology = asyncHandler(async (req, res) => {
  const tech = await technologyService.createTechnology(req.body);
  res.status(201).json({ success: true, data: tech });
});

export const updateTechnology = asyncHandler(async (req, res) => {
  const tech = await technologyService.updateTechnology(req.params.id, req.body);
  res.json({ success: true, data: tech });
});

export const deleteTechnology = asyncHandler(async (req, res) => {
  await technologyService.deleteTechnology(req.params.id);
  res.json({ success: true, message: 'Technology deleted' });
});
