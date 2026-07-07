// routes/enrollmentRoutes.js
import express from "express";
import { adminOnly, protect } from "../../middlewares/auth.js";
import { approveEnrollment, cancelEnrollmentRequest, getAllEnrollmentRequests, getEnrollmentRequestsByCourse, getMyEnrollments, rejectEnrollment, requestEnrollment, updateEnrollmentRequest } from "./enrollmen.controller.js";

const enrollmenRouter = express.Router();

enrollmenRouter.post("/request", protect, upload.single("screenshot"), requestEnrollment);
enrollmenRouter.put("/:id/update", protect, upload.single("screenshot"), updateEnrollmentRequest);
enrollmenRouter.delete("/:id/cancel", protect, cancelEnrollmentRequest);
enrollmenRouter.get('/my-enrollments', protect, getMyEnrollments);

// 🔴 الأدمن يشوف الطلبات
enrollmenRouter.get("/requests", protect, adminOnly, getAllEnrollmentRequests);
enrollmenRouter.get('/course/:courseId', protect, adminOnly, getEnrollmentRequestsByCourse);


// 🔴 الأدمن يوافق
enrollmenRouter.put("/:id/approve", protect, adminOnly, approveEnrollment);

// 🔴 الأدمن يرفض
enrollmenRouter.put("/:id/reject", protect, adminOnly, rejectEnrollment);

export default enrollmenRouter;