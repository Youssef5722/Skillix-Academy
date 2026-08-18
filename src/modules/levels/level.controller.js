import CourseModel from '../../../database/models/course.model.js';
import LevelModel from '../../../database/models/level.model.js';
import { AppError } from '../../utils/appError.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import DOMPurify from 'isomorphic-dompurify';
import { generateMonthsAndSessions } from '../../utils/scheduleGenerator.js';
import MonthModel from '../../../database/models/month.model.js';
import SessionModel from '../../../database/models/session.model.js';
import ContentModel from '../../../database/models/content.model.js'; // Sprint 4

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
    meta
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

  // ── تحديد تاريخ بداية هذا الليفل ──────────────────────────────────────────
  // إذا كان هناك ليفل سابق في نفس الكورس، يبدأ هذا الليفل في اليوم التالي
  // لنهاية الليفل السابق. وإلا يبدأ من تاريخ بداية الكورس.
  const previousLevel = await LevelModel.findOne({ courseId }).sort({ levelNumber: -1 });
  let levelStartDate;
  if (previousLevel && previousLevel.endDate) {
    const nextDay = new Date(previousLevel.endDate);
    nextDay.setDate(nextDay.getDate() + 1);
    levelStartDate = nextDay;
  } else {
    levelStartDate = new Date(course.startDate);
  }

  // إنشاء الليفل باستخدام تاريخ البداية المحسوب
  const level = await LevelModel.create({
    courseId,
    levelNumber,
    title: sanitizedTitle,
    description: sanitizedDescription,
    objectives: sanitizedObjectives,
    order: order,
    durationMonths,
    meta,
    isActive: true,
    startDate: levelStartDate,
  });

  // ── استدعاء دالة الجدولة ──────────────────────────────────────────────────
  const monthsAndSessions = generateMonthsAndSessions(
    levelStartDate,
    course.allowedDays,
    [durationMonths],
    8 // عدد الحصص في كل شهر
  );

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
      isActive: true,
      order: i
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
        isActive: true,
        order: j
      });
    }
  }

  // ── تخزين تاريخ نهاية الليفل (آخر حصة في آخر شهر) ───────────────────────
  const lastMonth = monthsAndSessions[monthsAndSessions.length - 1];
  const levelEndDate = lastMonth.sessions[lastMonth.sessions.length - 1];

  // Sprint 4 — update course meta counters after level creation
  // Query AFTER save so the new level is included in the total
  const allLevels = await LevelModel.find({ courseId: level.courseId });
  const totalDuration = allLevels.reduce((sum, l) => sum + (l.durationMonths || 0), 0);
  await CourseModel.findByIdAndUpdate(level.courseId, {
    $inc: { 'meta.levelsCount': 1 },
    $set: { 'meta.totalDurationMonths': totalDuration },
  });

  // Sprint 4 — set level meta.monthsCount and endDate after auto-generation
  const monthCount = await MonthModel.countDocuments({ levelId: level._id });
  await LevelModel.findByIdAndUpdate(level._id, {
    $set: {
      'meta.monthsCount': monthCount,
      endDate: levelEndDate,
    },
  });

  return res.status(201).json({ success: true, data: { level } });
});

// تحديث مستوى
export const updateLevel = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  const {
    title,
    description,
    objectives,
    meta,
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

  if (meta !== undefined) level.meta = meta;
  if (isActive !== undefined) level.isActive = isActive;

  await level.save();

  return res.status(200).json({ success: true, data: { level } });
});
// حذف مستوى
export const deleteLevel = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const level = await LevelModel.findById(id);
  if (!level) {
    return next(new AppError('Level not found', 404));
  }

  // Sprint 4 — Phase D: cascade delete children before removing level
  // Order: Content → Sessions → Months → Level
  await ContentModel.deleteMany({ levelId: level._id });
  await SessionModel.deleteMany({ levelId: level._id });
  await MonthModel.deleteMany({ levelId: level._id });

  // Delete the level itself
  await LevelModel.findByIdAndDelete(id);

  // ── إعادة جدولة الليفلات اللاحقة ──────────────────────────────────────────
  // البحث عن كل الليفلات التي تأتي بعد الليفل المحذوف (levelNumber أكبر منه)
  const subsequentLevels = await LevelModel.find({
    courseId: level.courseId,
    levelNumber: { $gt: level.levelNumber },
  }).sort({ levelNumber: 1 });

  if (subsequentLevels.length > 0) {
    // جلب بيانات الكورس (نحتاجها لـ allowedDays)
    const course = await CourseModel.findById(level.courseId);

    // ⚠️ تحذير مهم (موافقة مالك المنتج):
    // إعادة الجدولة التالية تحذف الحصص والمحتوى القديمة للليفلات اللاحقة
    // وتُنشئها من جديد بـ IDs جديدة. أي سجلات تقدم (contentProgress) كانت
    // مرتبطة بالحصص أو المحتوى القديمة لهذه الليفلات ستصبح سجلات يتيمة
    // (orphaned records)، أي أن تقدم الطلاب في تلك الليفلات سيُفقد.
    // هذا سلوك مقصود ومعتمد من مالك المنتج وليس خطأً.

    // تحديد نقطة البداية: نهاية الليفل الذي يسبق المحذوف مباشرةً
    const levelBeforeDeleted = await LevelModel.findOne({
      courseId: level.courseId,
      levelNumber: { $lt: level.levelNumber },
    }).sort({ levelNumber: -1 });

    let previousEndDate = levelBeforeDeleted?.endDate || null;

    for (const subsequentLevel of subsequentLevels) {
      // أ) حذف المحتوى والحصص والشهور القديمة لهذا الليفل
      await ContentModel.deleteMany({ levelId: subsequentLevel._id });
      await SessionModel.deleteMany({ levelId: subsequentLevel._id });
      await MonthModel.deleteMany({ levelId: subsequentLevel._id });

      // ب) تحديد تاريخ البداية الجديد
      let newStartDate;
      if (previousEndDate) {
        const nextDay = new Date(previousEndDate);
        nextDay.setDate(nextDay.getDate() + 1);
        newStartDate = nextDay;
      } else {
        newStartDate = new Date(course.startDate);
      }

      // ج) إعادة توليد الشهور والحصص
      const newMonthsAndSessions = generateMonthsAndSessions(
        newStartDate,
        course.allowedDays,
        [subsequentLevel.durationMonths],
        8
      );

      // د) إنشاء الشهور والحصص الجديدة
      for (let i = 0; i < newMonthsAndSessions.length; i++) {
        const { monthStart, monthEnd, sessions } = newMonthsAndSessions[i];
        const monthDoc = await MonthModel.create({
          levelId: subsequentLevel._id,
          courseId: course._id,
          monthNumber: i + 1,
          title: `شهر ${i + 1}`,
          startDate: monthStart,
          endDate: monthEnd,
          sessionsCount: sessions.length,
          isActive: true,
          order: i
        });
        for (let j = 0; j < sessions.length; j++) {
          await SessionModel.create({
            monthId: monthDoc._id,
            levelId: subsequentLevel._id,
            courseId: course._id,
            sessionNumber: j + 1,
            title: `حصة ${j + 1}`,
            scheduledDate: sessions[j],
            isActive: true,
            order: j
          });
        }
      }

      // هـ) تحديث بيانات الليفل (startDate، endDate، meta.monthsCount)
      const newLastMonth = newMonthsAndSessions[newMonthsAndSessions.length - 1];
      const newLevelEndDate = newLastMonth.sessions[newLastMonth.sessions.length - 1];
      const newMonthCount = newMonthsAndSessions.length;

      await LevelModel.findByIdAndUpdate(subsequentLevel._id, {
        $set: {
          startDate: newStartDate,
          endDate: newLevelEndDate,
          'meta.monthsCount': newMonthCount,
        },
      });

      // تحديث previousEndDate للتكرار التالي في الحلقة
      previousEndDate = newLevelEndDate;
    }
  }

  // Sprint 4 — Phase C: recalculate course meta counters after level deletion
  // Query AFTER deletion so the deleted level is excluded from the total
  const remainingLevels = await LevelModel.find({ courseId: level.courseId });
  const totalDuration = remainingLevels.reduce((sum, l) => sum + (l.durationMonths || 0), 0);
  await CourseModel.findByIdAndUpdate(level.courseId, {
    $inc: { 'meta.levelsCount': -1 },
    $set: { 'meta.totalDurationMonths': totalDuration },
  });

  return res.status(200).json({ success: true, data: { deletedLevel: level } });
});
// الحصول على مستويات كورس معين
export const getLevelsByCourse = catchAsyncError(async (req, res, next) => {
  const { slug } = req.params;
  const course = await CourseModel.findOne({ slug });
  if (!course) {
    return next(new AppError('Course not found', 404));
  }
  const courseId = course._id;
  let levels = await LevelModel.find({ courseId })
    .populate('courseId', 'title -_id')
    .select("-createdAt -updatedAt -__v")
    .sort({ order: 1 })
    .lean();

  levels = await Promise.all(levels.map(async (level) => {
    let months = await MonthModel.find({ levelId: level._id })
      .select("-createdAt -updatedAt -__v")
      .sort({ monthNumber: 1 })
      .lean();

    months = await Promise.all(months.map(async (month) => {
      const sessions = await SessionModel.find({ monthId: month._id })
        .select("_id title sessionNumber duration scheduledDate")
        .sort({ sessionNumber: 1 })
        .lean();
      return { ...month, sessions };
    }));

    delete level._id;
    return { ...level, months };
  }));

  return res.status(200).json({ success: true, data: { levels } });
});

// الحصول على مستويات كورس معين بواسطة courseId
export const getLevelsByCourseId = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;
  const course = await CourseModel.findById(courseId);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }
  let levels = await LevelModel.find({ courseId })
    .populate('courseId', 'title -_id')
    .select("-createdAt -updatedAt -__v")
    .sort({ order: 1 })
    .lean();

  levels = await Promise.all(levels.map(async (level) => {
    let months = await MonthModel.find({ levelId: level._id })
      .select("-createdAt -updatedAt -__v")
      .sort({ monthNumber: 1 })
      .lean();

    months = await Promise.all(months.map(async (month) => {
      const sessions = await SessionModel.find({ monthId: month._id })
        .select("_id title sessionNumber duration scheduledDate")
        .sort({ sessionNumber: 1 })
        .lean();
      return { ...month, sessions };
    }));

    delete level._id;
    return { ...level, months };
  }));

  return res.status(200).json({ success: true, data: { levels } });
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

  return res.status(200).json({ success: true, data: { level } });
});