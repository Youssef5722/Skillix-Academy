import { getSessionContentIfAvailable } from './content.controller.js';
// عرض محتوى الحصة فقط إذا كان موعدها قد حان
import express from 'express';
import {
  createContent,
  getAllContent,
  getContent,
  updateContent,
  deleteContent,
  getContentBySession,
  searchContent,
  // getSessionContentForStudent
} from './content.controller.js';
import { adminOnly, protect } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { createContentValidation, getAllContentValidation, idParamValidation, searchContentValidation, sessionIdParamValidation, updateContentValidation } from './content.validation.js';
// import checkEnrollment from '../../middlewares/checkEnrollment.js';

const contentRouter = express.Router();

contentRouter.use(protect);
// Public routes
contentRouter.get('/search',adminOnly,validate(searchContentValidation,'query'), searchContent);
contentRouter.get('/session/:sessionId/available', validate(sessionIdParamValidation,'params'), getSessionContentIfAvailable);
// contentRouter.get('/session/:sessionId/student',validate(sessionIdParamValidation,'params'), getSessionContentForStudent);

// Protected routes (require authentication)

// Admin/Instructor routes
contentRouter.post('/',adminOnly, validate(createContentValidation), createContent);
contentRouter.patch('/:id',adminOnly,validate(idParamValidation,'params'), validate(updateContentValidation), updateContent);
contentRouter.get('/',adminOnly,validate(getAllContentValidation,'query'), getAllContent);
contentRouter.get('/:id',adminOnly,validate(idParamValidation,'params'), getContent);
contentRouter.get('/session/:sessionId/admin',adminOnly,validate(sessionIdParamValidation,'params'), getContentBySession);
contentRouter.delete('/:id',adminOnly,validate(idParamValidation,'params'), deleteContent);

export default contentRouter;