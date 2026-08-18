import ReviewModel from '../../../database/models/review.model.js';
import CourseModel from '../../../database/models/course.model.js';
import EnrollmentModel from '../../../database/models/enrollment.model.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import { AppError } from '../../utils/appError.js';

// Helper — recalculate and persist course rating average
const recalculateCourseRating = async (courseId) => {
  const reviews = await ReviewModel.find({ courseId, isApproved: true });
  const avg = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;
  await CourseModel.findByIdAndUpdate(courseId, {
    'rating.average': avg,
    'rating.count': reviews.length
  });
};

// POST / — Student submits a review
export const createReview = catchAsyncError(async (req, res, next) => {
  const { courseId, rating, review } = req.body;
  const studentId = req.user._id;

  const enrollment = await EnrollmentModel.findOne({
    studentId,
    courseId,
    status: { $in: ['active', 'completed'] }
  });

  if (!enrollment) {
    return next(new AppError("You must be enrolled in this course to leave a review", 403));
  }

  const existingReview = await ReviewModel.findOne({ studentId, courseId });
  if (existingReview) {
    return next(new AppError("You have already reviewed this course.", 409));
  }

  const courseExists = await CourseModel.findById(courseId);
  if (!courseExists) {
    return next(new AppError("Course not found.", 404));
  }

  try {
    const newReview = await ReviewModel.create({
      studentId,
      courseId,
      rating,
      review,
      isApproved: false
    });
    res.status(201).json({ success: true, data: newReview });
  } catch (err) {
    // Duplicate key error — student already reviewed this course
    if (err.code === 11000) {
      return next(new AppError('You have already submitted a review for this course', 409));
    }
    throw err;
  }
});

// GET /course/:courseId — Public, approved reviews only
export const getCourseReviews = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;

  const reviews = await ReviewModel.find({ courseId, isApproved: true })
    .populate('studentId', 'name')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, data: reviews });
});

// GET /my/:courseId — Student's own review (any status)
export const getMyReview = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;
  const studentId = req.user._id;

  const review = await ReviewModel.findOne({ studentId, courseId });
  res.status(200).json({ success: true, data: review || null });
});

// GET /pending — Admin: all unapproved reviews
export const getPendingReviews = catchAsyncError(async (req, res, next) => {
  const reviews = await ReviewModel.find({ isApproved: false })
    .populate('studentId', 'name email')
    .populate('courseId', 'title slug')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, data: reviews });
});

// PUT /:id/approve — Admin: approve review and update rating
export const approveReview = catchAsyncError(async (req, res, next) => {
  const review = await ReviewModel.findById(req.params.id);
  if (!review) return next(new AppError('Review not found', 404));

  review.isApproved = true;
  review.approvedBy = req.user._id;
  review.approvedAt = new Date();
  await review.save();

  await recalculateCourseRating(review.courseId);

  res.status(200).json({ success: true, data: review });
});

// DELETE /:id — Admin: delete review and recalculate rating
export const deleteReview = catchAsyncError(async (req, res, next) => {
  const review = await ReviewModel.findByIdAndDelete(req.params.id);
  if (!review) return next(new AppError('Review not found', 404));

  await recalculateCourseRating(review.courseId);

  res.status(200).json({ success: true, data: null });
});
