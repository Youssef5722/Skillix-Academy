import SystemSettingModel from '../../../database/models/systemSetting.model.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import { AppError } from '../../utils/appError.js';

// GET /public — No auth required. Returns all settings with category 'general'.
// Note: The SystemSetting model has no isPublic field; 'general' category is used as the public tier.
export const getPublicSettings = catchAsyncError(async (req, res, next) => {
  const settings = await SystemSettingModel.find({ category: 'general' })
    .select('-updatedBy');

  res.status(200).json({ success: true, data: settings });
});

// GET / — Admin only. All settings with optional ?category= filter.
export const getAllSettings = catchAsyncError(async (req, res, next) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;

  const settings = await SystemSettingModel.find(filter)
    .populate('updatedBy', 'name email');

  res.status(200).json({ success: true, data: settings });
});

// GET /:key — Admin only. Single setting by key.
export const getSetting = catchAsyncError(async (req, res, next) => {
  const setting = await SystemSettingModel.findOne({ key: req.params.key });
  if (!setting) return next(new AppError(`Setting '${req.params.key}' not found`, 404));

  res.status(200).json({ success: true, data: setting });
});

// PUT /:key — Admin only. Create or update by key.
export const upsertSetting = catchAsyncError(async (req, res, next) => {
  const { value, category, description } = req.body;

  const updateData = { value };
  if (category !== undefined) updateData.category = category;
  if (description !== undefined) updateData.description = description;
  updateData.updatedBy = req.user._id;

  const setting = await SystemSettingModel.findOneAndUpdate(
    { key: req.params.key },
    { $set: updateData },
    { upsert: true, new: true, runValidators: true }
  );

  res.status(200).json({ success: true, data: setting });
});

// DELETE /:key — Admin only.
export const deleteSetting = catchAsyncError(async (req, res, next) => {
  const setting = await SystemSettingModel.findOneAndDelete({ key: req.params.key });
  if (!setting) return next(new AppError(`Setting '${req.params.key}' not found`, 404));

  res.status(200).json({ success: true, data: null });
});
