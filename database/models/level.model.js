import { Schema, model } from 'mongoose';

const LevelSchema = new Schema({
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  levelNumber: { type: Number, required: true },
  title: { type: String, required: true },
  description: String,
  objectives: [String],
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  durationMonths: { type: Number, required: true }, // عدد الأشهر في هذا الليفل  
  startDate: { type: Date, required: true }, // ميعاد بداية الكورس
  endDate: { type: Date },
  meta: { // denormalized fields useful for quick listing
    monthsCount: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// ensure unique levelNumber per course (avoid duplicates)
LevelSchema.index({ courseId: 1, levelNumber: 1 }, { unique: true });
LevelSchema.index({ courseId: 1, order: 1 });
const LevelModel =model('Level', LevelSchema); 
export default LevelModel
