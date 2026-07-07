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
/**
 * @swagger
 * /month:
 *   post:
 *     summary: Create a new month (Admin only)
 *     tags: [Months]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, levelId, courseId, monthNumber]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Month 1
 *               levelId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               courseId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               monthNumber:
 *                 type: number
 *                 example: 1
 *     responses:
 *       201:
 *         description: Month created
 */
monthRouter.post('/', protect, adminOnly, validate(createMonthSchema), createMonth);

/**
 * @swagger
 * /month/{id}:
 *   put:
 *     summary: Update a month (Admin only)
 *     tags: [Months]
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
 *                 example: Month 2
 *     responses:
 *       200:
 *         description: Month updated
 */
monthRouter.put('/:id', protect, adminOnly, validate(updateMonthSchema), updateMonth);

/**
 * @swagger
 * /month/{id}:
 *   delete:
 *     summary: Delete a month (Admin only)
 *     tags: [Months]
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
 *         description: Month deleted
 */
monthRouter.delete('/:id', protect, adminOnly, deleteMonth);

// Routes for all authenticated users
/**
 * @swagger
 * /month/{id}:
 *   get:
 *     summary: Get month by ID
 *     tags: [Months]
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
 *         description: Month details
 */
monthRouter.get('/:id', protect,checkEnrollment, getMonthById);

/**
 * @swagger
 * /month/level/{levelId}:
 *   get:
 *     summary: Get months by level ID
 *     tags: [Months]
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
 *         description: List of months
 */
monthRouter.get('/level/:levelId', protect,checkEnrollment, validate(paramsMonthSchema, 'params'), getMonthsByLevel);

/**
 * @swagger
 * /month/course/{courseId}:
 *   get:
 *     summary: Get months by course ID
 *     tags: [Months]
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
 *         description: List of months
 */
monthRouter.get('/course/:courseId', protect,checkEnrollment, validate(paramsMonthSchema, 'params'), getMonthsByCourse);

export default monthRouter;
