import express from 'express';
import { createCourse, deleteCourse, getAllCourses, getCourseId, getCoursesByCategory, updateCourse } from './course.controller.js';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { createCourseSchema, updateCourseSchema } from './course.validation.js';

const courseRouter = express.Router();

courseRouter.get('/', getAllCourses);
courseRouter.get('/category/:category', getCoursesByCategory);
courseRouter.get('/:id', getCourseId);
courseRouter.post('/',protect ,adminOnly, validate(createCourseSchema), createCourse);
courseRouter.put('/:id',protect ,adminOnly, validate(updateCourseSchema), updateCourse);
courseRouter.delete('/:id',protect ,adminOnly, deleteCourse);


export default courseRouter;