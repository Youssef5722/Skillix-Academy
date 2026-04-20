// middlewares/checkEnrollment.js
import EnrollmentModel from "../../database/models/enrollment.model.js";
import { AppError } from "../utils/appError.js";
import { catchAsyncError } from "../utils/catchAsyncError.js";

const checkEnrollment = catchAsyncError(async (req, res, next) => {

    const { courseId } = req.params; // لازم تمرر courseId في الـ route
    const studentId = req.user._id;  // جاي من الـ Auth Middleware

    // دور على اشتراك الطالب في الكورس
    const enrollment = await EnrollmentModel.findOne({
      studentId,
      courseId,
      status: "active"
    });

    if (!enrollment) {
      return next(new AppError("You are not enrolled in this course or your request is not approved yet.",403))
    }

    // ✅ الطالب مسموح له يدخل
    next();
})

export default checkEnrollment;
