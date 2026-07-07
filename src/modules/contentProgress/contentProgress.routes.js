import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { upsertProgressSchema } from './contentProgress.validation.js';
import {
  upsertProgress,
  getMyProgress,
  getContentProgress,
  getAllProgressAdmin
} from './contentProgress.controller.js';

const contentProgressRouter = express.Router();

/**
 * @swagger
 * /progress:
 *   post:
 *     summary: Update content progress
 *     tags: [Progress]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [contentId, courseId]
 *             properties:
 *               contentId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               courseId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               status:
 *                 type: string
 *                 example: completed
 *               progress:
 *                 type: number
 *                 example: 100
 *               timeSpent:
 *                 type: number
 *                 example: 600
 *     responses:
 *       200:
 *         description: Progress updated
 */
contentProgressRouter.post('/', protect, validate(upsertProgressSchema), upsertProgress);

/**
 * @swagger
 * /progress/course/{courseId}:
 *   get:
 *     summary: Get my progress for a course
 *     tags: [Progress]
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
 *         description: Progress data
 */
contentProgressRouter.get('/course/:courseId', protect, getMyProgress);

/**
 * @swagger
 * /progress/content/{contentId}:
 *   get:
 *     summary: Get my progress for specific content
 *     tags: [Progress]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: contentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Content progress
 */
contentProgressRouter.get('/content/:contentId', protect, getContentProgress);

/**
 * @swagger
 * /progress/admin/course/{courseId}:
 *   get:
 *     summary: Get all progress for course (Admin only)
 *     tags: [Progress]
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
 *         description: All student progress for course
 */
contentProgressRouter.get('/admin/course/:courseId', protect, adminOnly, getAllProgressAdmin);

export default contentProgressRouter;
