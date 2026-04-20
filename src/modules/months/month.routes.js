import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { 
  createMonth, 
  deleteMonth, 
  getMonthById, 
  getMonthsByLevel, 
  getMonthsByCourse, 
  updateMonth 
} from './month.controller.js';
import { validate } from '../../middlewares/validation.js';
import { 
  createMonthSchema, 
  updateMonthSchema, 
  paramsMonthSchema 
} from './month.validation.js';
import checkEnrollment from '../../middlewares/checkEnrollment.js';

const monthRouter = express.Router();

// Routes for admin only
monthRouter.post('/', protect, adminOnly, validate(createMonthSchema), createMonth);
monthRouter.put('/:id', protect, adminOnly, validate(updateMonthSchema), updateMonth);
monthRouter.delete('/:id', protect, adminOnly, deleteMonth);

// Routes for all authenticated users
monthRouter.get('/:id', protect,checkEnrollment, getMonthById);
monthRouter.get('/level/:levelId', protect,checkEnrollment, validate(paramsMonthSchema, 'params'), getMonthsByLevel);
monthRouter.get('/course/:courseId', protect,checkEnrollment, validate(paramsMonthSchema, 'params'), getMonthsByCourse);

export default monthRouter;
