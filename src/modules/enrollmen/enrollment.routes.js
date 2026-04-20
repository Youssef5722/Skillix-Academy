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
enrollmenRouter.post(
  "/request",
  protect,
  upload.single("screenshot"),
  validate(requestEnrollmentSchema, 'body'), // فالديشن البادي
  requestEnrollment
);

enrollmenRouter.put(
  "/:id/update",
  protect,
  upload.single("screenshot"),
  validate(updateEnrollmentSchema, 'body'), // فالديشن البادي فقط
  updateEnrollmentRequest
);

enrollmenRouter.delete(
  "/:id/cancel",
  protect,
  validate(cancelEnrollmentSchema, 'params'), // فالديشن البارامس
  cancelEnrollmentRequest
);

enrollmenRouter.get('/my-enrollments', protect, getMyEnrollments);

// 🔴 الأدمن يشوف الطلبات
enrollmenRouter.get("/requests", protect, adminOnly, getAllEnrollmentRequests);

enrollmenRouter.get(
  '/course/:courseId',
  protect,
  adminOnly,
  validate(requestEnrollmentSchema, 'params'), // نفس الفالديشن لكن للبارامس
  getEnrollmentRequestsByCourse
);

// 🔴 الأدمن يوافق/يرفض
enrollmenRouter.put(
  "/:id/approve",
  protect,
  adminOnly,
  validate(approveOrRejectEnrollmentSchema, 'params'),
  approveEnrollment
);

enrollmenRouter.put(
  "/:id/reject",
  protect,
  adminOnly,
  validate(approveOrRejectEnrollmentSchema, 'params'),
  rejectEnrollment
);

export default enrollmenRouter;