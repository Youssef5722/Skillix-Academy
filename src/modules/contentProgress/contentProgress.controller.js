import ContentProgressModel from '../../../database/models/contentProgress.model.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import { AppError } from '../../utils/appError.js';

// POST / — Create or update progress (student's own only)
export const upsertProgress = catchAsyncError(async (req, res, next) => {
  const { contentId, courseId, sessionId, status, progress, timeSpent } = req.body;
  const studentId = req.user._id;

  const update = { courseId };
  if (sessionId !== undefined) update.sessionId = sessionId;
  if (status !== undefined) update.status = status;
  if (progress !== undefined) update.progress = progress;
  if (timeSpent !== undefined) update.timeSpent = timeSpent;
  update.lastAccessedAt = new Date();
  if (status === 'completed') update.completedAt = new Date();

  const record = await ContentProgressModel.findOneAndUpdate(
    { studentId, contentId },
    { $set: update },
    { upsert: true, new: true, runValidators: true }
  );

  res.status(200).json({ success: true, data: record });
});

// GET /course/:courseId — Student's own progress for a course
export const getMyProgress = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;
  const studentId = req.user._id;

  const records = await ContentProgressModel.find({ studentId, courseId })
    .populate('contentId', 'title contentType order');

  res.status(200).json({ success: true, data: records });
});

// GET /content/:contentId — Single progress record for current student
export const getContentProgress = catchAsyncError(async (req, res, next) => {
  const { contentId } = req.params;
  const studentId = req.user._id;

  const record = await ContentProgressModel.findOne({ studentId, contentId });

  res.status(200).json({ success: true, data: record || null });
});

// GET /admin/course/:courseId — All students' progress (admin only)
export const getAllProgressAdmin = catchAsyncError(async (req, res, next) => {
  const { courseId } = req.params;

  const records = await ContentProgressModel.find({ courseId })
    .populate('studentId', 'name email')
    .populate('contentId', 'title contentType order');

  res.status(200).json({ success: true, data: records });
});
