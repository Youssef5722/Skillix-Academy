import { Schema, model } from 'mongoose';

const ReviewSchema = new Schema({
  studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  review: String,
  isApproved: { type: Boolean, default: false, index: true },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date
}, {
  timestamps: true
});

// optional: one review per student per course
ReviewSchema.index({ studentId: 1, courseId: 1 }, { unique: true });
const ReviewModel =model('Review', ReviewSchema) 
export default ReviewModel