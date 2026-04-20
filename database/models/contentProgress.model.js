import { Schema, model } from 'mongoose';

const QuizAttemptSchema = new Schema({
  attemptDate: { type: Date, default: Date.now },
  score: Number,
  answers: [{
    questionId: String,
    answer: Schema.Types.Mixed,
    isCorrect: Boolean
  }]
}, { _id: false });

const AssignmentSubmissionSchema = new Schema({
  submissionDate: { type: Date, default: Date.now },
  submission: {
    type: { type: String, enum: ['file','text','url'] },
    content: String,
    fileName: String
  },
  grade: {
    score: Number,
    feedback: String,
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    gradedAt: Date
  }
}, { _id: false });

const ContentProgressSchema = new Schema({
  studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  sessionId: { type: Schema.Types.ObjectId, ref: 'Session' },
  contentId: { type: Schema.Types.ObjectId, ref: 'Content', required: true, index: true },
  status: { type: String, enum: ['not_started','in_progress','completed'], default: 'not_started', index: true },
  progress: { type: Number, default: 0 }, // percentage
  timeSpent: { type: Number, default: 0 }, // seconds
  lastAccessedAt: Date,
  completedAt: Date,
  quizAttempts: [QuizAttemptSchema],
  assignments: [AssignmentSubmissionSchema]
}, {
  timestamps: true
});

// ensure one progress record per student-content
ContentProgressSchema.index({ studentId: 1, contentId: 1 }, { unique: true });
ContentProgressSchema.index({ studentId: 1, courseId: 1 });
const ContentProgressModel =  model('ContentProgress', ContentProgressSchema); 
export default ContentProgressModel
