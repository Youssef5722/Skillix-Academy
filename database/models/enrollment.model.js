import { Schema, model } from 'mongoose';

const EnrollmentSchema = new Schema({
  studentId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  courseId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true, 
    index: true 
  },

  // حالة الاشتراك: تبدأ بطلب (pending) ثم تتحول لاحقًا
  status: { 
    type: String, 
    enum: ['pending','active','completed','suspended','cancelled'], 
    default: 'pending', 
    index: true 
  },

  enrollmentDate: { type: Date, default: Date.now },
  approvedAt: { type: Date }, // لو الأدمن وافق

  // snapshot لتسهيل العرض في الـ Dashboard بدون populate
  snapshot: {
    courseTitle: String,
    courseSlug: String,
    instructorName: String
  },

  // ملخص تقدم الطالب
  progressSummary: {
    completedSessionsCount: { type: Number, default: 0 },
    overallProgress: { type: Number, default: 0 }, // 0-100
    lastAccessedAt: Date
  },

  // بيانات الدفع (لو حبيت توسعها مستقبلاً)
  payment: {
    amount: Number,
    currency: String,
    paymentMethod: String,
    transactionId: String,
    paymentDate: Date,
    screenshotUrl: String, // صورة التحويل البنكي
    status: { 
      type: String, 
      enum: ['pending','completed','failed','refunded'], 
      default: 'pending' 
    }
  },

  // الشهادة
  certificate: {
    issued: { type: Boolean, default: false },
    issueDate: Date,
    certificateUrl: String,
    certificateId: String
  }
}, {
  timestamps: true
});

// unique per student-course
EnrollmentSchema.index({ studentId: 1, courseId: 1 }, { unique: true });
EnrollmentSchema.index({ courseId: 1, status: 1 });
EnrollmentSchema.index({ studentId: 1, status: 1 });

const EnrollmentModel = model('Enrollment', EnrollmentSchema);
export default EnrollmentModel;
