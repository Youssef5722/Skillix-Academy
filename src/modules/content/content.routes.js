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
  getSessionContentForStudent
} from './content.controller.js';
import { adminOnly, protect } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { createContentValidation, getAllContentValidation, idParamValidation, searchContentValidation, sessionIdParamValidation, updateContentValidation } from './content.validation.js';
import checkEnrollment from '../../middlewares/checkEnrollment.js';

const contentRouter = express.Router();

contentRouter.use(protect);
// Public routes
/**
 * @swagger
 * /content/search:
 *   get:
 *     summary: Search content (Admin only)
 *     tags: [Content]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Search results
 */
contentRouter.get('/search', protect, adminOnly,validate(searchContentValidation,'query'), searchContent);

/**
 * @swagger
 * /content/session/{sessionId}/available:
 *   get:
 *     summary: Get available content for session
 *     tags: [Content]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Available content
 */
contentRouter.get('/session/:sessionId/available', validate(sessionIdParamValidation,'params'), getSessionContentIfAvailable);

/**
 * @swagger
 * /content/session/{sessionId}/student:
 *   get:
 *     summary: Get session content for student
 *     tags: [Content]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session content
 */
contentRouter.get('/session/:sessionId/student', checkEnrollment, getSessionContentForStudent);

// Protected routes (require authentication)

// Admin/Instructor routes
/**
 * @swagger
 * /content:
 *   post:
 *     summary: Create new content (Admin only)
 *     tags: [Content]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, contentType, sessionId, order]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Video 1
 *               contentType:
 *                 type: string
 *                 example: video
 *               sessionId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               order:
 *                 type: number
 *                 example: 1
 *               payload:
 *                 type: object
 *                 example: {"videoUrl": "https://youtube.com/xyz"}
 *     responses:
 *       201:
 *         description: Content created
 */
contentRouter.post('/', protect, adminOnly, validate(createContentValidation), createContent);

/**
 * @swagger
 * /content/{id}:
 *   patch:
 *     summary: Update content (Admin only)
 *     tags: [Content]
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
 *                 example: Updated Video
 *     responses:
 *       200:
 *         description: Content updated
 */
contentRouter.patch('/:id', protect, adminOnly,validate(idParamValidation,'params'), validate(updateContentValidation), updateContent);

/**
 * @swagger
 * /content:
 *   get:
 *     summary: Get all content (Admin only)
 *     tags: [Content]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of all content
 */
contentRouter.get('/', protect, adminOnly,validate(getAllContentValidation,'query'), getAllContent);

/**
 * @swagger
 * /content/{id}:
 *   get:
 *     summary: Get content by ID (Admin only)
 *     tags: [Content]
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
 *         description: Content details
 */
contentRouter.get('/:id', protect, adminOnly,validate(idParamValidation,'params'), getContent);

/**
 * @swagger
 * /content/session/{sessionId}/admin:
 *   get:
 *     summary: Get content by session (Admin only)
 *     tags: [Content]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session content details
 */
contentRouter.get('/session/:sessionId/admin', protect, adminOnly,validate(sessionIdParamValidation,'params'), getContentBySession);

/**
 * @swagger
 * /content/{id}:
 *   delete:
 *     summary: Delete content (Admin only)
 *     tags: [Content]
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
 *         description: Content deleted
 */
contentRouter.delete('/:id', protect, adminOnly,validate(idParamValidation,'params'), deleteContent);

export default contentRouter;