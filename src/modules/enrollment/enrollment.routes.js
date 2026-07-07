// routes/enrollmentRoutes.js
import express from "express";
import { adminOnly, protect } from "../../middlewares/auth.js";
// import { validate } from "../../middlewares/validate.js"; // تحتاج لإنشاء هذا الميدل وير
// import { upload } from "../../middlewares/multerConfig.js"; // ميدل وير للرفع

import {
  approveEnrollment,
  cancelEnrollmentRequest,
  getAllEnrollmentRequests,
  getEnrollmentRequestsByCourse,
  getMyEnrollments,
  rejectEnrollment,
  requestEnrollment,
  updateEnrollmentRequest
} from "./enrollment.controller.js";
import {
  requestEnrollmentSchema,
  updateEnrollmentSchema,
  cancelEnrollmentSchema,
  approveOrRejectEnrollmentSchema
} from "./enrollment.validation.js"; // افترضت أن الفالديشن في ملف منفصل
import upload from "../../middlewares/upload.js";
import { validate } from "../../middlewares/validation.js";

const enrollmenRouter = express.Router();

// تطبيق الفالديشن مع الـ multer للرفع
/**
 * @swagger
 * /enrollments/request:
 *   post:
 *     summary: Submit enrollment request
 *     tags: [Enrollments]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [courseId]
 *             properties:
 *               courseId:
 *                 type: string
 *                 example: 60d21b4667d0d8992e610c85
 *               screenshot:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Enrollment requested
 */
enrollmenRouter.post(
  "/request",
  protect,
  upload.single("screenshot"),
  validate(requestEnrollmentSchema, 'body'), // فالديشن البادي
  requestEnrollment
);

/**
 * @swagger
 * /enrollments/{id}/update:
 *   put:
 *     summary: Update enrollment request
 *     tags: [Enrollments]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               screenshot:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Request updated
 */
enrollmenRouter.put(
  "/:id/update",
  protect,
  upload.single("screenshot"),
  validate(updateEnrollmentSchema, 'body'), // فالديشن البادي فقط
  updateEnrollmentRequest
);

/**
 * @swagger
 * /enrollments/{id}/cancel:
 *   delete:
 *     summary: Cancel enrollment request
 *     tags: [Enrollments]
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
 *         description: Request cancelled
 */
enrollmenRouter.delete(
  "/:id/cancel",
  protect,
  validate(cancelEnrollmentSchema, 'params'), // فالديشن البارامس
  cancelEnrollmentRequest
);

/**
 * @swagger
 * /enrollments/my-enrollments:
 *   get:
 *     summary: Get my enrollments
 *     tags: [Enrollments]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of my enrollments
 */
enrollmenRouter.get('/my-enrollments', protect, getMyEnrollments);

// 🔴 الأدمن يشوف الطلبات
/**
 * @swagger
 * /enrollments/requests:
 *   get:
 *     summary: Get all enrollment requests (Admin only)
 *     tags: [Enrollments]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of enrollment requests
 */
enrollmenRouter.get("/requests", protect, adminOnly, getAllEnrollmentRequests);

/**
 * @swagger
 * /enrollments/course/{courseId}:
 *   get:
 *     summary: Get requests by course (Admin only)
 *     tags: [Enrollments]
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
 *         description: List of requests for course
 */
enrollmenRouter.get(
  '/course/:courseId',
  protect,
  adminOnly,
  validate(requestEnrollmentSchema, 'params'), // نفس الفالديشن لكن للبارامس
  getEnrollmentRequestsByCourse
);

// 🔴 الأدمن يوافق/يرفض
/**
 * @swagger
 * /enrollments/{id}/approve:
 *   put:
 *     summary: Approve enrollment (Admin only)
 *     tags: [Enrollments]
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
 *         description: Enrollment approved
 */
enrollmenRouter.put(
  "/:id/approve",
  protect,
  adminOnly,
  validate(approveOrRejectEnrollmentSchema, 'params'),
  approveEnrollment
);

/**
 * @swagger
 * /enrollments/{id}/reject:
 *   put:
 *     summary: Reject enrollment (Admin only)
 *     tags: [Enrollments]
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
 *         description: Enrollment rejected
 */
enrollmenRouter.put(
  "/:id/reject",
  protect,
  adminOnly,
  validate(approveOrRejectEnrollmentSchema, 'params'),
  rejectEnrollment
);

export default enrollmenRouter;