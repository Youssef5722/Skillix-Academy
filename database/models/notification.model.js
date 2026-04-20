import { Schema, model } from 'mongoose';

const NotificationSchema = new Schema({
  recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['course_update','new_content','assignment_due','certificate','payment','general'], default: 'general' },
  title: String,
  message: String,
  data: Schema.Types.Mixed,
  isRead: { type: Boolean, default: false, index: true },
  readAt: Date
}, {
  timestamps: true
});
const NotificatioModel = model('Notification', NotificationSchema);
export default NotificatioModel
