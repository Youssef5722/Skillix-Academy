import NotificationModel from '../../../database/models/notification.model.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import { AppError } from '../../utils/appError.js';

// GET / — Current user's notifications (support ?unread=true)
export const getMyNotifications = catchAsyncError(async (req, res, next) => {
  const filter = { recipientId: req.user._id };
  if (req.query.unread === 'true') filter.isRead = false;

  const notifications = await NotificationModel.find(filter)
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, data: notifications });
});

// PATCH /:id/read — Mark single notification as read
export const markAsRead = catchAsyncError(async (req, res, next) => {
  const notification = await NotificationModel.findById(req.params.id);
  if (!notification) return next(new AppError('Notification not found', 404));

  if (notification.recipientId.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied', 403));
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  res.status(200).json({ success: true, data: notification });
});

// PATCH /read-all — Mark all user's notifications as read
export const markAllAsRead = catchAsyncError(async (req, res, next) => {
  await NotificationModel.updateMany(
    { recipientId: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  res.status(200).json({ success: true, data: null });
});

// DELETE /:id — Delete user's own notification
export const deleteNotification = catchAsyncError(async (req, res, next) => {
  const notification = await NotificationModel.findById(req.params.id);
  if (!notification) return next(new AppError('Notification not found', 404));

  if (notification.recipientId.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied', 403));
  }

  await NotificationModel.findByIdAndDelete(req.params.id);

  res.status(200).json({ success: true, data: null });
});

// POST /admin/bulk — Admin sends notification to multiple users
export const sendBulkNotification = catchAsyncError(async (req, res, next) => {
  const { userIds, type, title, message } = req.body;

  if (!Array.isArray(userIds) || userIds.length === 0) {
    return next(new AppError('userIds must be a non-empty array', 400));
  }

  await Promise.all(
    userIds.map((userId) =>
      NotificationModel.create({
        recipientId: userId,
        type: type || 'general',
        title,
        message
      })
    )
  );

  res.status(201).json({ success: true, data: { sent: userIds.length } });
});
