import MonthModel from '../../../database/models/month.model.js';
import LevelModel from '../../../database/models/level.model.js';
import CourseModel from '../../../database/models/course.model.js';
import { AppError } from '../../utils/appError.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import DOMPurify from 'isomorphic-dompurify';

// إنشاء شهر جديد
export const createMonth = catchAsyncError(async (req, res, next) => {
  const {
    levelId,
    courseId,
    monthNumber,
    title,
    description,
    objectives,
    order,
    startDate,
    endDate
  } = req.body;

  // تنقية المدخلات
  const sanitizedTitle = DOMPurify.sanitize(title);
  const sanitizedDescription = description ? DOMPurify.sanitize(description) : '';
  const sanitizedObjectives = objectives ? objectives.map(obj => DOMPurify.sanitize(obj)) : [];
    
  // التحقق من وجود المستوى
  const level = await LevelModel.findById(levelId);
  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  // التحقق من وجود الكورس
  const course = await CourseModel.findById(courseId);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }

  // التحقق من عدم تكرار رقم الشهر في نفس المستوى
  const exists = await MonthModel.findOne({ levelId, monthNumber });
  if (exists) {
    return next(new AppError('Month number already exists for this level', 409));
  }

  // منع الإنشاء اليدوي للشهور
  return next(new AppError('إنشاء الشهور يتم تلقائيًا عند إضافة الليفل ولا يمكن إنشاؤها يدويًا. يمكنك فقط تعديل بيانات الشهر بعد إنشائه.', 403));
});

// تحديث شهر
export const updateMonth = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  const {
    title,
    description,
    objectives,
    isActive,
    startDate,
    endDate
  } = req.body;

  const month = await MonthModel.findById(id);
  if (!month) {
    return next(new AppError('Month not found', 404));
  }

  // تنقية المدخلات
  if (title) month.title = DOMPurify.sanitize(title);
  if (description) month.description = DOMPurify.sanitize(description);
  if (objectives) month.objectives = objectives.map(obj => DOMPurify.sanitize(obj));
  if (isActive !== undefined) month.isActive = isActive;
  if (startDate !== undefined) month.startDate = startDate;
  if (endDate !== undefined) month.endDate = endDate;

  await month.save();

  return res.status(200).json({ success: true, data: { month } });
});

// حذف شهر
export const deleteMonth = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const month = await MonthModel.findById(id);
  if (!month) {
    return next(new AppError('Month not found', 404));
  }

  await MonthModel.findByIdAndDelete(id);
  return res.status(200).json({ success: true, data: { deletedMonth: month } });
});

// الحصول على أشهر مستوى معين
export const getMonthsByLevel = catchAsyncError(async (req, res, next) => {
  const { levelId } = req.params;
  
  const level = await LevelModel.findById(levelId);
  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  const months = await MonthModel.find({ levelId })
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v")
    .sort({ order: 1 });

  return res.status(200).json({ success: true, data: { months } });
});

// الحصول على أشهر كورس معين
export const getMonthsByCourse = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;
  
  const course = await CourseModel.findById(courseId);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }

  const months = await MonthModel.find({ courseId, isActive: true })
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v")
    .sort({ order: 1 });

  return res.status(200).json({ success: true, data: { months } });
});

// الحصول على شهر بالـ ID
export const getMonthById = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const month = await MonthModel.findById(id)
    .populate('levelId', 'title levelNumber -_id')
    .populate('courseId', 'title -_id')
    .select("-__v");

  if (!month) {
    return next(new AppError('Month not found', 404));
  }

  return res.status(200).json({ success: true, data: { month } });
});