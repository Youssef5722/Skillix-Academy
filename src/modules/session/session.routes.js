import express from 'express';
import {
  createSession,
  updateSession,
  deleteSession,
  getSessionsByMonth,
  getSessionsByLevel,
  getSessionsByCourse,
  getSessionById
} from './session.controller.js';
import {
  createSessionValidation,
  updateSessionValidation,
  getSessionsByMonthValidation,
  getSessionsByLevelValidation,
  getSessionsByCourseValidation,
  getSessionByIdValidation,
  deleteSessionValidation,
  
} from './session.validation.js';
import { validate } from '../../middlewares/validation.js';
import { adminOnly, protect } from '../../middlewares/auth.js';
import checkEnrollment from '../../middlewares/checkEnrollment.js';

const sessionRouter = express.Router();

// Public routes (no authentication required)
sessionRouter.get('/month/:monthId', protect,checkEnrollment, validate(getSessionsByMonthValidation, 'params'), getSessionsByMonth);
sessionRouter.get('/level/:levelId', protect,checkEnrollment, validate(getSessionsByLevelValidation, 'params'), getSessionsByLevel);
sessionRouter.get('/course/:courseId', protect,checkEnrollment, validate(getSessionsByCourseValidation, 'params'), getSessionsByCourse);
sessionRouter.get('/:id', protect,checkEnrollment, validate(getSessionByIdValidation, 'params'), getSessionById);

// Protected routes (authentication required)
sessionRouter.post('/', protect,adminOnly, validate(createSessionValidation), createSession);
sessionRouter.put('/:id', protect,adminOnly, validate(getSessionByIdValidation, 'params'), validate(updateSessionValidation), updateSession);
sessionRouter.delete('/:id', protect,adminOnly, validate(deleteSessionValidation, 'params'), deleteSession);

export default sessionRouter;
