import mongoose from 'mongoose';
import ContentModel from '../../../database/models/content.model.js';
import SessionModel from '../../../database/models/session.model.js';
import { AppError } from '../../utils/appError.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
// import CourseModel from '../../../database/models/course.model.js';

// Create new content
export const createContent = catchAsyncError(async (req, res, next) => {
  const { sessionId, contentType, title, description, payload, order } = req.body;

  // ✅ تحقق من الحقول الأساسية
  if (!sessionId || !contentType || !title || !payload || order === undefined) {
    return next(new AppError("sessionId, contentType, payload, title and order are required", 400));
  }

  // ✅ تأكد إن الـ Session موجودة
  const session = await SessionModel.findById(sessionId).populate({
    path: "monthId",
    populate: {
      path: "levelId",
      populate: {
        path: "courseId"
      }
    }
  });
  const contentOrder = await ContentModel.findOne({ sessionId, order })
  
  if (contentOrder) {
    return next(new AppError("content order already exists in this session", 409));
  }
  if (!session) {
    return next(new AppError("Session not found", 404));
  }
  
  // ✅ استنتاج monthId, levelId, courseId من الـ session
  const monthId = session.monthId?._id;
  const levelId = session.monthId?.levelId?._id;
  const courseId = session.monthId?.levelId?.courseId?._id;
  
  // ✅ إنشاء الكونتنت
  const content = await ContentModel.create({
    sessionId,
    monthId,
    levelId,
    courseId,
    contentType,     // video / pdf / text / quiz ...
    title,
    description,
    payload,         // رابط الفيديو, نص, ملف .. إلخ
    order: order || 0
  });
  
  res.status(201).json({
    success: true,
    message: "Content created successfully",
    data: content,
  });
});

// عرض محتوى الحصة فقط إذا كان موعدها قد حان
export const getSessionContentIfAvailable = catchAsyncError(async (req, res, next) => {
  const { sessionId } = req.params;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const session = await SessionModel.findById(sessionId);
  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  if (session.scheduledDate > today) {
    return next(new AppError('المحتوى غير متاح بعد، انتظر موعد الحصة!', 403));
  }

  const contents = await ContentModel.find({ sessionId: session._id });

  return res.status(200).json({
    success: true,
    data: { session, contents }
  });
});

export const getSessionContentForStudent = catchAsyncError(async (req, res, next) => {
  const { sessionId } = req.params;

  // ✅ middleware checkEnrollment ضمنيًا تأكد إن الطالب مسجل في الكورس
  // ومررنا لينا `req.course` أو `req.session` أو على الأقل سمح بالوصول هنا

  const session = await SessionModel.findById(sessionId);
  if (!session) {
    return next(new AppError("Session not found", 404));
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (session.scheduledDate && session.scheduledDate > today) {
    const readableDate = session.scheduledDate.toDateString();
    return next(new AppError(`This session will open on ${readableDate}`, 403));
  }

  const content = await ContentModel.find({ sessionId })
    .select("title description contentType payload order");

  if (!content || content.length === 0) {
    return next(new AppError("No content found for this session", 404));
  }

  res.status(200).json({
    success: true,
    data: content,
  });
});

// Get all content with filtering
export const getAllContent = catchAsyncError(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    contentType,
    sessionId,
    sortBy = 'order',
    sortOrder = 'asc'
  } = req.query;

  // ✅ Build filter
  const filter = {};
  if (contentType) filter.contentType = contentType;
  if (sessionId) filter.sessionId = sessionId;

  // ✅ Whitelist sort fields
  const allowedSortFields = ['order', 'title', 'createdAt'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'order';
  const sort = { [sortField]: sortOrder === 'desc' ? -1 : 1 };

  // ✅ Pagination with limit cap
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);
  const skip = (pageNum - 1) * limitNum;
  
  const total = await ContentModel.countDocuments(filter);

  const content = await ContentModel.find(filter)
  .populate('sessionId', 'title')
  .populate('monthId', 'title')
  .populate('levelId', 'title')
  .populate('courseId', 'title')
  .sort(sort)
  .skip(skip)
  .limit(limitNum);

  return res.status(200).json({
    success: true,
    data: { results: content.length, total, content }
  });
});


// Get single content by ID
export const getContent = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const content = await ContentModel.findById(id)
    .populate('sessionId', 'title')
    .populate('monthId', 'title')
    .populate('levelId', 'title')
    .populate('courseId', 'title');

  if (!content) {
    return next(new AppError('Content not found', 404));
  }

  return res.status(200).json({ success: true, data: content });
});

// Get session content for students (with enrollment check)


// Update content
export const updateContent = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  // ✅ whitelist للحقول المسموح تعديلها
  const allowedUpdates = ["title", "description", "payload", "order", "sessionId"];
  const updateData = {};

  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

  // ✅ لو admin غيّر الـ sessionId → حدّث باقي الـ IDs تلقائي
  if (updateData.sessionId) {
    const session = await SessionModel.findById(updateData.sessionId)
      .populate({
        path: "monthId",
        populate: {
          path: "levelId",
          populate: { path: "courseId" }
        }
      });

    if (!session) {
      return next(new AppError("Session not found", 404));
    }

    updateData.monthId = session.monthId._id;
    updateData.levelId = session.monthId.levelId._id;
    updateData.courseId = session.monthId.levelId.courseId._id;
  }

  // ✅ Redundancy check for order and sessionId
  if (updateData.order !== undefined || updateData.sessionId !== undefined) {
    const existingContent = await ContentModel.findById(id);
    if (!existingContent) {
      return next(new AppError("Content not found", 404));
    }
    const checkSessionId = updateData.sessionId || existingContent.sessionId;
    const checkOrder = updateData.order !== undefined ? updateData.order : existingContent.order;

    const conflict = await ContentModel.findOne({ _id: { $ne: id }, sessionId: checkSessionId, order: checkOrder });
    if (conflict) {
      return next(new AppError("Content order already exists in this session", 409));
    }
  }

  // ✅ التحديث
  const content = await ContentModel.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!content) {
    return next(new AppError("Content not found", 404));
  }

  res.status(200).json({
    success: true,
    data: content,
  });
});


// Delete content
export const deleteContent = catchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const content = await ContentModel.findByIdAndDelete(id);

  if (!content) {
    return next(new AppError('Content not found', 404));
  }

  return res.status(200).json({ success: true, data: null });
});


// Get content by session
export const getContentBySession = catchAsyncError(async (req, res, next) => {
  const { sessionId } = req.params;
  const { contentType, sortBy = "order", sortOrder = "asc" } = req.query;

  // ✅ تحقق من وجود الـ session
  const session = await SessionModel.findById(sessionId);
  if (!session) {
    return next(new AppError("Session not found", 404));
  }

  // ✅ بناء الفلتر
  const filter = { sessionId };
  if (contentType) filter.contentType = contentType;

  // ✅ حماية حقل الفرز
  const allowedSortFields = ["order", "title", "createdAt"];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : "order";
  const sort = { [sortField]: sortOrder === "desc" ? -1 : 1 };

  // ✅ جلب المحتوى مباشرة بدون populate
  const content = await ContentModel.find(filter).sort(sort);

  return res.status(200).json({
    success: true,
    data: {
      session: {
        id: session._id,
        title: session.title,
        courseId: session.courseId,
        monthId: session.monthId,
        levelId: session.levelId,
      },
      results: content.length,
      content,
    },
  });
});


// Bulk update order
// export const updateContentOrder = catchAsyncError(async (req, res, next) => {
//   const { updates } = req.body;

//   if (!Array.isArray(updates)) {
//     return next(new AppError('Updates must be an array', 400));
//   }

//   const bulkOps = updates.map(update => ({
//     updateOne: {
//       filter: { _id: update.id },
//       update: { order: update.order }
//     }
//   }));

//   await ContentModel.bulkWrite(bulkOps);

//   res.status(200).json({
//     status: 'success',
//     message: 'Content order updated successfully'
//   });
// });

// Search content (Admin only)

// Search content (Admin only)
export const searchContent = catchAsyncError(async (req, res, next) => {
  const { q, contentType, courseId, limit } = req.query;

  // limit جاي جاهز من Joi (default 10 ومقيد بـ max 100)
  const finalLimit = Math.min(limit, 50); // نعمل cap إضافي لو حابب تحافظ على max = 50

  const extraFilters = {};
  if (contentType) extraFilters.contentType = contentType;
  if (courseId && mongoose.Types.ObjectId.isValid(courseId)) {
    extraFilters.courseId = courseId;
  }

  let content;
  try {
    // باستخدام text index
    const filter = { $text: { $search: q }, ...extraFilters };

    content = await ContentModel.find(filter, {
      score: { $meta: 'textScore' }
    })
      .sort({ score: { $meta: 'textScore' } })
      .select('title description contentType payload courseId sessionId order createdAt')
      .limit(finalLimit);
  } catch (err) {
    // fallback regex لو مفيش text index
    const regex = { $regex: q, $options: 'i' };
    const filter = {
      $or: [{ title: regex }, { description: regex }],
      ...extraFilters
    };

    content = await ContentModel.find(filter)
      .select('title description contentType payload courseId sessionId order createdAt')
      .limit(finalLimit);
  }

  return res.status(200).json({
    success: true,
    data: { results: content.length, content },
  });
});
