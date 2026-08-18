import express from 'express';
import { createCourse, deleteCourse, getAllCourses, getCourseId, getCoursesByCategory, updateCourse } from './course.controller.js';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { createCourseSchema, updateCourseSchema } from './course.validation.js';

const courseRouter = express.Router();

/**
 * @swagger
 * /course:
 *   get:
 *     summary: Get all courses
 *     tags: [Courses]
 *     security: []
 *     responses:
 *       200:
 *         description: List of all active courses
 */
courseRouter.get('/', getAllCourses);

/**
 * @swagger
 * /course/category/{category}:
 *   get:
 *     summary: Get courses by category
 *     tags: [Courses]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: category
 *         required: true
 *         schema:
 *           type: string
 *         example: "programming"
 *     responses:
 *       200:
 *         description: List of courses in category
 */
courseRouter.get('/category/:category', getCoursesByCategory);

/**
 * @swagger
 * /course/{id}:
 *   get:
 *     summary: Get course by ID
 *     tags: [Courses]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Course details
 *       404:
 *         description: Course not found
 */
courseRouter.get('/:id', getCourseId);

/**
 * @swagger
 * /course:
 *   post:
 *     summary: Create new course (Admin only)
 *     tags: [Courses]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, slug, category,price, startDate, endDate, allowedDays]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Node.js Basics
 *               slug:
 *                 type: string
 *                 example: nodejs-basics
 *               description:
 *                 type: string
 *                 example: Learn Node.js from scratch
 *               thumbnail:
 *                 type: string
 *                 example: https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSRWf3LdalZsfKmE1IftEe7VtGCATTvnb8U1eMh67-JLw&s=10
 *               subtitle:
 *                 type: string
 *                 example: Master the backend
 *               introVideoId:
 *                 type: string
 *                 example: dQw4w9WgXcQ
 *               isActive:
 *                 type: boolean
 *                 example: true
 *               category:
 *                 type: string
 *                 example: programming
 *               difficulty:
 *                 type: string
 *                 example: beginner
 *               prerequisites:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Basic HTML", "Understanding of Web"]
 *               learningOutcomes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Build a full-stack app", "Deploy to production"]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["nodejs", "backend", "api"]
 *               price:
 *                 type: number
 *                 example: 100
 *               currency:
 *                 type: string
 *                 example: EGP 
 *               startDate:
 *                 type: string
 *                 format: date
 *                 example: 2026-08-01
 *               endDate:
 *                 type: string
 *                 format: date
 *                 example: 2026-09-01
 *               allowedDays:
 *                 type: array
 *                 items:
 *                   type: number
 *                 example: [1, 3]
 *     responses:
 *       201:
 *         description: Course created successfully
 */
courseRouter.post('/',protect ,adminOnly, validate(createCourseSchema), createCourse);

/**
 * @swagger
 * /course/{id}:
 *   put:
 *     summary: Update course (Admin only)
 *     tags: [Courses]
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
 *                 example: Node.js Advanced
 *               subtitle:
 *                 type: string
 *                 example: Master the backend
 *               introVideoId:
 *                 type: string
 *                 example: dQw4w9WgXcQ
 *               isActive:
 *                 type: boolean
 *                 example: true
 *               category:
 *                 type: string
 *                 example: programming
 *               difficulty:
 *                 type: string
 *                 example: beginner
 *               prerequisites:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Basic HTML", "Understanding of Web"]
 *               learningOutcomes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["Build a full-stack app", "Deploy to production"]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["nodejs", "backend", "api"]
 *               price:
 *                 type: number
 *                 example: 100
 *     responses:
 *       200:
 *         description: Course updated
 */
courseRouter.put('/:id',protect ,adminOnly, validate(updateCourseSchema), updateCourse);

/**
 * @swagger
 * /course/{id}:
 *   delete:
 *     summary: Delete course (Admin only)
 *     tags: [Courses]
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
 *         description: Course deleted
 */
courseRouter.delete('/:id',protect ,adminOnly, deleteCourse);


export default courseRouter;