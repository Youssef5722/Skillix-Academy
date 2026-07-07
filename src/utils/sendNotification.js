import NotificationModel from '../../database/models/notification.model.js';

/**
 * Reusable helper — creates a notification document.
 * @param {Object} opts
 * @param {string} opts.userId       - recipient user ID
 * @param {string} opts.type         - notification type enum
 * @param {string} opts.title        - short title
 * @param {string} opts.message      - message body
 * @param {Object} [opts.data]       - optional extra data payload
 * @param {string} [opts.relatedId]  - Sprint 4: related document ID
 * @param {string} [opts.relatedModel] - Sprint 4: related model name
 */
const sendNotification = async ({ userId, type, title, message, data, relatedId, relatedModel }) => {
  await NotificationModel.create({
    recipientId: userId,
    type: type || 'general',
    title,
    message,
    data,
    // Sprint 4 — persist relatedId / relatedModel when provided
    ...(relatedId && { relatedId }),
    ...(relatedModel && { relatedModel }),
  });
};

export default sendNotification;
