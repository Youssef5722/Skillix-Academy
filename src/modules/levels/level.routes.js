import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { createLevel, deleteLevel, getLevelById, getLevelsByCourse, getLevelsByCourseId, updateLevel } from './level.controller.js';
import { validate } from '../../middlewares/validation.js';
import { createLevelSchema, updateLevelSchema } from './level.validation.js';
import checkEnrollment from '../../middlewares/checkEnrollment.js';

const levelRouter = express.Router();

/**
 * @swagger
 * /level:
 *   post:
 *     summary: Create a new level (Admin only)
 *     tags: [Levels]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courseId, levelNumber, title, durationMonths]
 *             properties:
 *               courseId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               levelNumber:
 *                 type: number
 *                 example: 1
 *               title:
 *                 type: string
 *                 example: Introduction to Programming
 *               description:
 *                 type: string
 *                 example: Basic concepts of programming and problem-solving
 *               objectives:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example:
 *                   - "MVC pattern in node"
 *                   - "ORM and models"
 *                   - "Authentication and authorization"
 *               order:
 *                 type: number
 *                 example: 1
 *               durationMonths:
 *                 type: number
 *                 example: 1
 *     responses:
 *       201:
 *         description: Level created
 */
levelRouter.post('/', protect, adminOnly,validate(createLevelSchema),createLevel);

/**
 * @swagger
 * /level/{id}:
 *   put:
 *     summary: Update a level (Admin only)
 *     tags: [Levels]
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
 *                 example: Level 2
 *     responses:
 *       200:
 *         description: Level updated
 */
levelRouter.put('/:id', protect, adminOnly,validate(updateLevelSchema),updateLevel);

/**
 * @swagger
 * /level/{id}:
 *   delete:
 *     summary: Delete a level (Admin only)
 *     tags: [Levels]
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
 *         description: Level deleted
 */
levelRouter.delete('/:id', protect, adminOnly,deleteLevel);

/**
 * @swagger
 * /level/{id}:
 *   get:
 *     summary: Get level by ID
 *     tags: [Levels]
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
 *         description: Level details
 */
levelRouter.get('/:id',protect,checkEnrollment,getLevelById);

/**
 * @swagger
 * /level/slug/{slug}:
 *   get:
 *     summary: Get levels by course slug
 *     tags: [Levels]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of levels
 */
levelRouter.get('/slug/:slug',protect,checkEnrollment, getLevelsByCourse);

/**
 * @swagger
 * /level/course/{courseId}:
 *   get:
 *     summary: Get levels by course ID
 *     tags: [Levels]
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
 *         description: List of levels
 */
levelRouter.get('/course/:courseId',protect,checkEnrollment, getLevelsByCourseId);
export default levelRouter;