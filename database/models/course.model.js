import { Schema, model } from 'mongoose';

const InstructorSub = new Schema({
  id: { type: Schema.Types.ObjectId, ref: 'User' }, // optional link to user
  name: String,
  bio: String,
  picture: String
}, { _id: false });

const RatingSub = new Schema({
  average: { type: Number, default: 0 }, // aggregate
  count: { type: Number, default: 0 }
}, { _id: false });

const CourseSchema = new Schema({
  title: { type: String, required: true, trim: true, index: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String },
  thumbnail: String,
  category: { type: String, index: true },
  difficulty: { type: String, enum: ['beginner','intermediate','advanced'], default: 'beginner' },
  price: { type: Number, default: 0 },
  currency: { type: String, default: 'EGP' },
  isActive: { type: Boolean, default: true },
  instructor: InstructorSub,
  prerequisites: [String],
  learningOutcomes: [String],
  tags: [String],
  subtitle: { type: String, required: false, maxlength: 160 },
  introVideoId: { type: String, required: false },
  enrollmentCount: { type: Number, default: 0 },
  rating: RatingSub,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startDate: { type: Date, required: true }, // ميعاد بداية الكورس
  endDate: { type: Date },
  allowedDays: {
  type: [Number],   // 0 = Sunday, 6 = Saturday
  required: true,
  default: []       // لتفادي null في الكورسات الجديدة
}
,
  meta: { // denormalized fields useful for quick listing
    levelsCount: { type: Number, default: 0 },
    totalDurationMonths: { type: Number, default: 0 }
  }
  

}, {
  timestamps: true
});

// indexes
CourseSchema.index({ isActive: 1 });
CourseSchema.index({ "rating.average": -1 });
const CourseModel =model('Course', CourseSchema); 
export default CourseModel
