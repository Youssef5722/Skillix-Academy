import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { createLevel, deleteLevel, getLevelById, getLevelsByCourse, updateLevel } from './level.controller.js';
import { validate } from '../../middlewares/validation.js';
import { createLevelSchema, updateLevelSchema } from './level.validation.js';
import checkEnrollment from '../../middlewares/checkEnrollment.js';

const levelRouter = express.Router();

levelRouter.post('/', adminOnly,validate(createLevelSchema),createLevel);
levelRouter.put('/:id', adminOnly,validate(updateLevelSchema),updateLevel);
levelRouter.delete('/:id', adminOnly,deleteLevel);
levelRouter.get('/:id',protect,checkEnrollment,getLevelById);
levelRouter.get('/slug/:slug',protect,checkEnrollment, getLevelsByCourse);

export default levelRouter;