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

// Public routes (no authentication required) -> Wait, actually they are protected
/**
 * @swagger
 * /session/month/{monthId}:
 *   get:
 *     summary: Get sessions by month ID
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: monthId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of sessions
 */
sessionRouter.get('/month/:monthId', protect,checkEnrollment, validate(getSessionsByMonthValidation, 'params'), getSessionsByMonth);

/**
 * @swagger
 * /session/level/{levelId}:
 *   get:
 *     summary: Get sessions by level ID
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: levelId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of sessions
 */
sessionRouter.get('/level/:levelId', protect,checkEnrollment, validate(getSessionsByLevelValidation, 'params'), getSessionsByLevel);

/**
 * @swagger
 * /session/course/{courseId}:
 *   get:
 *     summary: Get sessions by course ID
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of sessions
 */
sessionRouter.get('/course/:courseId', protect,checkEnrollment, validate(getSessionsByCourseValidation, 'params'), getSessionsByCourse);

/**
 * @swagger
 * /session/{id}:
 *   get:
 *     summary: Get session by ID
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session details
 */
sessionRouter.get('/:id', protect,checkEnrollment, validate(getSessionByIdValidation, 'params'), getSessionById);

// Protected routes (authentication required)
/**
 * @swagger
 * /session:
 *   post:
 *     summary: Create a new session (Admin only)
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [monthId, levelId, courseId, sessionNumber, title, description, objectives, order, duration]
 *             properties:
 *               monthId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               levelId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               courseId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               sessionNumber:
 *                 type: number
 *                 example: 1
 *               title:
 *                 type: string
 *                 example: Session 1
 *               description:
 *                 type: string
 *                 example: Learn the basics of this session
 *               objectives:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Understand concepts", "Apply logic"]
 *               order:
 *                 type: number
 *                 example: 1
 *               duration:
 *                 type: number
 *                 example: 120
 *     responses:
 *       201:
 *         description: Session created
 */
sessionRouter.post('/', protect,adminOnly, validate(createSessionValidation), createSession);

/**
 * @swagger
 * /session/{id}:
 *   put:
 *     summary: Update a session (Admin only)
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Session 2
 *     responses:
 *       200:
 *         description: Session updated
 */
sessionRouter.put('/:id', protect,adminOnly, validate(getSessionByIdValidation, 'params'), validate(updateSessionValidation), updateSession);

/**
 * @swagger
 * /session/{id}:
 *   delete:
 *     summary: Delete a session (Admin only)
 *     tags: [Sessions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session deleted
 */
sessionRouter.delete('/:id', protect,adminOnly, validate(deleteSessionValidation, 'params'), deleteSession);

export default sessionRouter;
