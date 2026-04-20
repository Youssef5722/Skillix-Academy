import CourseModel from '../../../database/models/course.model.js';
import { AppError } from '../../utils/appError.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import DOMPurify from 'isomorphic-dompurify';

// إنشاء كورس جديد مع تنقية المدخلات
export const createCourse = catchAsyncError(async (req, res, next) => {
  const {
    title,
    slug,
    description,
    thumbnail,
    category,
    difficulty,
    price,
    currency,
    instructor,
    prerequisites,
    learningOutcomes,
    startDate,
    endDate,
    tags,
    allowedDays,
    mata
  } = req.body;

  // تنقية المدخلات من أي محتوى ضار
  const sanitizedDescription = description ? DOMPurify.sanitize(description) : '';
  const sanitizedTitle = DOMPurify.sanitize(title);
  const sanitizedCategory = category ? DOMPurify.sanitize(category) : '';
  const sanitizedPrerequisites = prerequisites ? prerequisites.map(p => DOMPurify.sanitize(p)) : [];
  const sanitizedLearningOutcomes = learningOutcomes ? learningOutcomes.map(l => DOMPurify.sanitize(l)) : [];
  const sanitizedTags = tags ? tags.map(t => DOMPurify.sanitize(t)) : [];

  // التأكد من عدم تكرار الـ slug
  const exists = await CourseModel.findOne({ slug });
  if (exists) {
    return next(new AppError('Slug already exists', 409));
  }

  // إعداد بيانات المدرب (اختياري)
  let instructorData = instructor;
  if (!instructorData && req.user) {
    instructorData = {
      id: req.user._id,
      name: req.user.name,
      bio: req.user.bio || '',
      picture: req.user.profilePicture || ''
    };
  }

  // إنشاء الكورس
  const course = await CourseModel.create({
    title: sanitizedTitle,
    slug,
    description: sanitizedDescription,
    thumbnail,
    category: sanitizedCategory,
    difficulty,
    price,
    currency,
    instructor: instructorData,
    prerequisites: sanitizedPrerequisites,
    learningOutcomes: sanitizedLearningOutcomes,
    tags: sanitizedTags,
    startDate,
    endDate,
    allowedDays,
    mata,
    createdBy: req.user._id
  });

  return res.status(201).json({
    message: 'success',
    course
  });
});

// تحديث الكورس مع تنقية المدخلات
export const updateCourse = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  const {
    title,
    slug,
    description,
    category,
    prerequisites,
    learningOutcomes,
    tags
  } = req.body;

  const course = await CourseModel.findById(id);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }

  
  // تنقية المدخلات
  if (title) course.title = DOMPurify.sanitize(title);
  if (description) course.description = DOMPurify.sanitize(description);
  if (category) course.category = DOMPurify.sanitize(category);
  if (prerequisites) course.prerequisites = prerequisites.map(p => DOMPurify.sanitize(p));
  if (learningOutcomes) course.learningOutcomes = learningOutcomes.map(l => DOMPurify.sanitize(l));
  if (tags) course.tags = tags.map(t => DOMPurify.sanitize(t));

  if (slug && slug !== course.slug) {
    const existingCourse = await CourseModel.findOne({ slug });
    if (existingCourse) {
      return next(new AppError('Slug already in use', 400));
    }
    course.slug = slug;
  }

  await course.save();

  return res.status(200).json({
    message: 'success',
    course
  });
});

// حذف الكورس مع التحقق من الملكية
export const deleteCourse = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const course = await CourseModel.findById(id);
  if (!course) {
    return next(new AppError('Course not found', 404));
  }


  await CourseModel.findByIdAndDelete(id);

  return res.status(200).json({
    message: 'success',
    deletedCourse: course
  });
});

// الحصول على كل الكورسات
export const getAllCourses = catchAsyncError(async (req, res, next) => {
  const courses = await CourseModel.find({})
    .populate('createdBy', 'name -_id')
    .select("-_id -createdAt -updatedAt -__v -instructor.id");

  res.json({
    message: "success",
    courses
  });
});

// الحصول على كورسات حسب الفئة
export const getCoursesByCategory = catchAsyncError(async (req, res, next) => {
  const { category } = req.params;
  const sanitizedCategory = DOMPurify.sanitize(category);

  const courses = await CourseModel.find({ category: sanitizedCategory })
    .populate('createdBy', 'name -_id')
    .select("-_id -createdAt -updatedAt -__v -instructor.id");

  if (courses.length === 0) {
    return next(new AppError('Courses not found', 404));
  }

  res.json({
    message: "success",
    courses
  });
});

// الحصول على كورس بالـ ID
export const getCourseId = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;
  
  const course = await CourseModel.findById(id)
    .populate('createdBy', 'name -_id')
    .select("-_id -createdAt -updatedAt -__v -instructor.id");

  if (!course) {
    return next(new AppError('Course not found', 404));
  }

  res.json({
    message: "success",
    course
  });
});
