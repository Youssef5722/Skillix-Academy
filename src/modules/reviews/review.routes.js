import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { createReviewSchema } from './review.validation.js';
import {
  createReview,
  getCourseReviews,
  getMyReview,
  getPendingReviews,
  approveReview,
  deleteReview
} from './review.controller.js';

const reviewRouter = express.Router();

// Public
/**
 * @swagger
 * /reviews/course/{courseId}:
 *   get:
 *     summary: Get reviews for a course
 *     tags: [Reviews]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of course reviews
 */
reviewRouter.get('/course/:courseId', getCourseReviews);

// Student
/**
 * @swagger
 * /reviews:
 *   post:
 *     summary: Submit a course review
 *     tags: [Reviews]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courseId, rating, review]
 *             properties:
 *               courseId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               rating:
 *                 type: number
 *                 example: 5
 *               review:
 *                 type: string
 *                 example: Great course!
 *     responses:
 *       201:
 *         description: Review submitted
 */
reviewRouter.post('/', protect, validate(createReviewSchema), createReview);

/**
 * @swagger
 * /reviews/my/{courseId}:
 *   get:
 *     summary: Get my review for a course
 *     tags: [Reviews]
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
 *         description: My review
 */
reviewRouter.get('/my/:courseId', protect, getMyReview);

// Admin
/**
 * @swagger
 * /reviews/pending:
 *   get:
 *     summary: Get pending reviews (Admin only)
 *     tags: [Reviews]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of pending reviews
 */
reviewRouter.get('/pending', protect, adminOnly, getPendingReviews);

/**
 * @swagger
 * /reviews/{id}/approve:
 *   put:
 *     summary: Approve a review (Admin only)
 *     tags: [Reviews]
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
 *         description: Review approved
 */
reviewRouter.put('/:id/approve', protect, adminOnly, approveReview);

/**
 * @swagger
 * /reviews/{id}:
 *   delete:
 *     summary: Delete a review (Admin only)
 *     tags: [Reviews]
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
 *         description: Review deleted
 */
reviewRouter.delete('/:id', protect, adminOnly, deleteReview);

export default reviewRouter;
