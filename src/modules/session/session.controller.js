import SessionModel from '../../../database/models/session.model.js';
import MonthModel from '../../../database/models/month.model.js';
import LevelModel from '../../../database/models/level.model.js';
import CourseModel from '../../../database/models/course.model.js';
import { AppError } from '../../utils/appError.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import DOMPurify from 'isomorphic-dompurify';

// Create a new session
export const createSession = catchAsyncError(async (req, res, next) => {
  const {
    monthId,
    levelId,
    courseId,
    sessionNumber,
    title,
    description,
    objectives,
    order,
    duration,
    scheduledDate,
    isLive
  } = req.body;

  // منع الإنشاء اليدوي للحصص
  return next(new AppError('إنشاء الحصص يتم تلقائيًا عند إضافة الليفل ولا يمكن إنشاؤها يدويًا. يمكنك فقط تعديل بيانات الحصة بعد إنشائها.', 403));
});

// Update a session
export const updateSession = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  const {
    title,
    description,
    objectives,
    duration,
    scheduledDate,
    isLive
  } = req.body;

  const session = await SessionModel.findById(id);
  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  // Sanitize inputs
  if (title) session.title = DOMPurify.sanitize(title);
  if (description) session.description = DOMPurify.sanitize(description);
  if (objectives) session.objectives = objectives.map(obj => DOMPurify.sanitize(obj));
  if (duration !== undefined) session.duration = duration;
  if (scheduledDate !== undefined) session.scheduledDate = scheduledDate;
  if (isLive !== undefined) session.isLive = isLive;

  await session.save();

  return res.status(200).json({ success: true, data: { session } });
});

// Delete a session
export const deleteSession = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const session = await SessionModel.findById(id);
  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  await SessionModel.findByIdAndDelete(id);
  return res.status(200).json({ success: true, data: { deletedSession: session } });
});

// Get sessions by month
export const getSessionsByMonth = catchAsyncError(async (req, res, next) => {
  const { monthId } = req.params;

  const month = await MonthModel.findById(monthId);
  if (!month) {
    return next(new AppError('Month not found', 404));
  }

  const sessions = await SessionModel.find({ monthId, isActive: true })
    .populate('monthId', 'title monthNumber -_id')
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v")
    .sort({ sessionNumber: 1 });

  return res.status(200).json({ success: true, data: { sessions } });
});

// Get sessions by level
export const getSessionsByLevel = catchAsyncError(async (req, res, next) => {
  const { levelId } = req.params;

  const level = await LevelModel.findById(levelId);
  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  const sessions = await SessionModel.find({ levelId, isActive: true })
    .populate('monthId', 'title monthNumber -_id')
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v")
    .sort({ order: 1 });

  return res.status(200).json({ success: true, data: { sessions } });
});

// Get sessions by course
export const getSessionsByCourse = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;

  const course = await CourseModel.findById(courseId);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }

  const sessions = await SessionModel.find({ courseId, isActive: true })
    .populate('monthId', 'title monthNumber -_id')
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v")
    .sort({ order: 1 });

  return res.status(200).json({ success: true, data: { sessions } });
});

// Get session by ID
export const getSessionById = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const session = await SessionModel.findById(id)
    .populate('monthId', 'title monthNumber -_id')
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v");

  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  return res.status(200).json({ success: true, data: { session } });
});
