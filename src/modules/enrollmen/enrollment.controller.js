// controllers/enrollmentController.js

import CourseModel from "../../../database/models/course.model.js";
import EnrollmentModel from "../../../database/models/enrollment.model.js";
import { AppError } from "../../utils/appError.js";
import { catchAsyncError } from "../../utils/catchAsyncError.js";

// 🟢 الطالب يرسل طلب انضمام للكورس
export const requestEnrollment = catchAsyncError(async (req, res,next) => {
    const { courseId } = req.body;
    const studentId = req.user._id; // جاي من الـ Auth Middleware بعد تسجيل الدخول

    // 1- تحقق أن الكورس موجود
    const course = await CourseModel.findById(courseId);
    if (!course) {
      return next(new AppError('Course not found', 404));
    }

    // 2- تحقق لو الطالب مقدم على نفس الكورس قبل كده
    const existing = await EnrollmentModel.findOne({ studentId, courseId });
    if (existing) {
      return next(new AppError(`You already have an enrollment request for this course. Current status: ${existing.status}` , 400))
    }
    const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : null;


    // 3- إنشاء طلب جديد
    const enrollment = await EnrollmentModel.create({
      studentId,
      courseId,
      status: "pending",
      snapshot: {
        courseTitle: course.title,
        courseSlug: course.slug,
        instructorName: course.instructor || "Admin"
      },
      payment: {
        status: "pending",
        screenshotUrl
      }
    });

    return res.status(201).json({
      success: true,
      message: "Enrollment request sent successfully. Please wait for admin approval.",
      data: enrollment
    });
})

export const getAllEnrollmentRequests = catchAsyncError(async (req, res) => {

    const enrollments = await EnrollmentModel.find({ status: "pending" })
      .populate("studentId", "name email")
      .populate("courseId", "title");

    return res.json({
      success: true,
      count: enrollments.length,
      data: enrollments
    });
  })
  // [GET] /api/enrollments/course/:courseId
  export const getEnrollmentRequestsByCourse = catchAsyncError(async (req, res,next) => {
      const { courseId } = req.params;
      
      // تأكد أن الكورس موجود
      const course = await CourseModel.findById(courseId);
      if (!course) {
        return next(new AppError("Course not Found",404))
      }
      
      // جيب كل الطلبات الخاصة بالكورس
      const enrollments = await EnrollmentModel.find({ courseId })
      .populate("studentId", "name email") // بيانات الطالب
      .sort({ createdAt: -1 }); 
      return res.json({
        success: true,
        message:"Enrollment requests fetched successfully",
        count: enrollments.length,
        data: enrollments
      })
})
export const approveEnrollment = catchAsyncError(async (req, res,next) => {

    const { id } = req.params; // enrollmentId

    const enrollment = await EnrollmentModel.findById(id);
    if (!enrollment) {
      return next(new AppError("Enrollment request not found.", 404));
    }

    if (enrollment.status !== "pending") {
      return next(new AppError("Enrollment request already processed.", 400));
    }

    enrollment.status = "active";
    enrollment.payment.status = "completed"; // الأدمن بيأكد أن الدفع تم
    enrollment.approvedAt = new Date();
    await enrollment.save();

    return res.json({
      success: true,
      message: "Enrollment request approved successfully.",
      data: enrollment
    });
})
export const rejectEnrollment = catchAsyncError(async (req, res,next) => {
    const { id } = req.params; // enrollmentId

    const enrollment = await EnrollmentModel.findById(id);
    if (!enrollment) {
      return next(new AppError("Enrollment request not found.", 404))
    }

    if (enrollment.status !== "pending") {
      return next(new AppError("Enrollment request already processed.", 400))
    }

    enrollment.status = "cancelled";
    enrollment.payment.status = "failed"; 
    await enrollment.save();

    return res.json({
      success: true,
      message: "Enrollment request rejected.",
      data: enrollment
    });
});
// 🟢 الطالب يعدل طلبه
export const updateEnrollmentRequest = catchAsyncError(async (req, res, next) => {
  const { id } = req.params; 
  const studentId = req.user._id;

  const enrollment = await EnrollmentModel.findOne({ _id: id, studentId });
  if (!enrollment) {
    return next(new AppError("Enrollment request not found.", 404));
  }

  if (enrollment.status !== "pending") {
    return next(new AppError("You can only update requests that are still pending.", 400));
  }

  const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : enrollment.payment.screenshotUrl;

  enrollment.payment = {
    ...enrollment.payment,
    screenshotUrl,
    amount: req.body.amount || enrollment.payment.amount,
    currency: req.body.currency || enrollment.payment.currency,
    paymentMethod: req.body.paymentMethod || enrollment.payment.paymentMethod
  };

  await enrollment.save();

  return res.json({
    success: true,
    message: "Enrollment request updated successfully.",
    data: enrollment
  });
});
// 🟢 الطالب يكنسل طلبه
export const cancelEnrollmentRequest = catchAsyncError(async (req, res, next) => {
  const { id } = req.params; // enrollmentId
  const studentId = req.user._id;

  const enrollment = await EnrollmentModel.findOne({ _id: id, studentId });
  if (!enrollment) {
    return next(new AppError("Enrollment request not found.", 404));
  }

  if (enrollment.status !== "pending") {
    return next(new AppError("You can only cancel requests that are still pending.", 400));
  }

  enrollment.status = "cancelled";
  enrollment.payment.status = "failed"; // الطلب اتكنسل → كأن الدفع لم يتم
  await enrollment.save();

  return res.json({
    success: true,
    message: "Enrollment request cancelled successfully.",
    data: enrollment
  });
});
// إرجاع قائمة طلبات الطالب مع حالتها
export const getMyEnrollments = async (req, res, next) => {
  try {
    const studentId = req.user._id; // من التوكن (بعد الـ protect middleware)

    const enrollments = await EnrollmentModel.find({ studentId })
      .select('courseId status enrollmentDate payment.status snapshot') // نجيب فقط الداتا المهمة
      .populate('courseId', 'title slug') // نضيف معلومات الكورس الأساسية

    res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments
    });
  } catch (err) {
    next(err);
  }
};