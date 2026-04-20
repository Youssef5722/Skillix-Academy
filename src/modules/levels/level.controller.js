import CourseModel from '../../../database/models/course.model.js';
import LevelModel from '../../../database/models/level.model.js';
import { AppError } from '../../utils/appError.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import DOMPurify from 'isomorphic-dompurify';
import { generateMonthsAndSessions } from '../../utils/scheduleGenerator.js';
import MonthModel from '../../../database/models/month.model.js';
import SessionModel from '../../../database/models/session.model.js';

// إنشاء مستوى جديد
export const createLevel = catchAsyncError(async (req, res, next) => {
  const {
    courseId,
    levelNumber,
    title,
    description,
    objectives,
    order,
    durationMonths,
    mata
  } = req.body;

  // تنقية المدخلات
  const sanitizedTitle = DOMPurify.sanitize(title);
  const sanitizedDescription = description ? DOMPurify.sanitize(description) : '';
  const sanitizedObjectives = objectives ? objectives.map(obj => DOMPurify.sanitize(obj)) : [];
  // التحقق من عدم تكرار رقم المستوى في نفس الكورس
  const exists = await LevelModel.findOne({ courseId, levelNumber });
  if (exists) {
    return next(new AppError('Level number already exists for this course', 409));
  }
  // التحقق من وجود الكورس
  if (!courseId) {
    return next(new AppError('Course not found', 404));
  }

  // جلب بيانات الكورس
  const course = await CourseModel.findById(courseId);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }

  // إنشاء الليفل
  const level = await LevelModel.create({
    courseId,
    levelNumber,
    title: sanitizedTitle,
    description: sanitizedDescription,
    objectives: sanitizedObjectives,
    order: order,
    durationMonths,
    mata,
    isActive: true,
    startDate: course.startDate // تعيين بداية الليفل كبداية الكورس (يمكنك تعديلها حسب الحاجة)
  });

  // استدعاء دالة الجدولة

  // monthsPerLevel: مصفوفة بعدد الشهور في كل ليفل في الكورس، هنا نستخدم فقط الليفل الحالي
  const monthsPerLevel = [durationMonths];
  const monthsAndSessions = generateMonthsAndSessions(
    course.startDate,
    course.allowedDays,
    monthsPerLevel,
    8 // عدد الحصص في كل شهر
  );
  // استيراد موديلات الشهور والحصص
    // const  = (await import('../../../database/models/month.model.js')).default;
    // const  = (await import('../../../database/models/session.model.js')).default;

  // إنشاء الشهور والحصص في قاعدة البيانات
  for (let i = 0; i < monthsAndSessions.length; i++) {
    const { monthStart, monthEnd, sessions } = monthsAndSessions[i];
    const monthDoc = await MonthModel.create({
      levelId: level._id,
      courseId: course._id,
      monthNumber: i + 1,
      title: `شهر ${i + 1}`,
      startDate: monthStart,
      endDate: monthEnd,
      sessionsCount: sessions.length,
      isActive: true
    });
    // إنشاء الحصص
    for (let j = 0; j < sessions.length; j++) {
      await SessionModel.create({
        monthId: monthDoc._id,
        levelId: level._id,
        courseId: course._id,
        sessionNumber: j + 1,
        title: `حصة ${j + 1}`,
        scheduledDate: sessions[j],
        isActive: true
      });
    }
  }

  return res.status(201).json({
    message: 'success',
    level
  });
});

// تحديث مستوى
export const updateLevel = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  const {
    title,
    description,
    objectives,
    mata,
    isActive
  } = req.body;

  const level = await LevelModel.findById(id);
  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  // تنقية المدخلات
  if (title) level.title = DOMPurify.sanitize(title);
  if (description) level.description = DOMPurify.sanitize(description);
  if (objectives) level.objectives = objectives.map(obj => DOMPurify.sanitize(obj));

  if (mata !== undefined) level.mata = mata;
  if (isActive !== undefined) level.isActive = isActive;

  await level.save();

  return res.status(200).json({
    message: 'success',
    level
  });
});
// حذف مستوى
export const deleteLevel = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const level = await LevelModel.findById(id);
  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  await LevelModel.findByIdAndDelete(id);
  return res.status(200).json({
    message: 'success',
    deletedLevel: level
  });
});
// الحصول على مستويات كورس معين
export const getLevelsByCourse = catchAsyncError(async (req, res, next) => {
  const { slug } = req.params;
  const course = await CourseModel.findOne({ slug });
  if (!course) {
    return next(new AppError('Course not found', 404));
  }
  const courseId = course._id;
  const levels = await LevelModel.find({ courseId })
    .populate('courseId', 'title -_id')
    .select("-_id -createdAt -updatedAt -__v")
    .sort({ order: 1 });

  res.json({
    message: "success",
    levels
  });
});
// الحصول على مستوى بالـ ID
export const getLevelById = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const level = await LevelModel.findById(id)
    .populate('courseId', 'title -_id')
    .select("-_id -createdAt -updatedAt -__v");

  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  res.json({
    message: "success",
    level
  });
});