import { Schema, model } from 'mongoose';

const QuestionSchema = new Schema({
  questionId: { type: String }, // optional client id
  question: String,
  type: { type: String, enum: ['multiple_choice','true_false','essay'], default: 'multiple_choice' },
  options: [String],
  correctAnswer: Schema.Types.Mixed, // could be String or Array
  points: { type: Number, default: 1 }
}, { _id: false });

const AssignmentSub = new Schema({
  instructions: String,
  dueDate: Date,
  maxScore: Number,
  submissionType: { type: String, enum: ['file','text','url'], default: 'file' }
}, { _id: false });
const ContentSchema = new Schema({
  sessionId: { type: Schema.Types.ObjectId, ref: 'Session', index: true },
  monthId: { type: Schema.Types.ObjectId, ref: 'Month', index: true },
  levelId: { type: Schema.Types.ObjectId, ref: 'Level' },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', index: true },
  contentType: { type: String, enum: ['video','pdf','audio','link','text','quiz','assignment'], required: true, index: true },
  title: { type: String, required: true },
  description: String,
  order: { type: Number,required: true, default: 1,unique: true,index: true, },

  // flexible content payload (only some fields used depending on contentType)
  payload: {
    // video
    videoUrl: String,
    videoDuration: Number,
    videoQuality: [String],
    subtitleUrl: String,

    // file (pdf, others)
    fileUrl: String,
    fileName: String,
    fileSize: Number,
    pageCount: Number,

    // audio
    audioUrl: String,
    audioDuration: Number,

    // link
    linkUrl: String,
    linkType: String,

    // text
    textContent: String,
    htmlContent: String,

    // quiz
    questions: [QuestionSchema],

    // assignment
    assignment: AssignmentSub
  },

  // access & monetization
  previewEnabled: { type: Boolean, default: false },
  downloadEnabled: { type: Boolean, default: false },

  // stats
  viewCount: { type: Number, default: 0 },
  downloadCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

// indexes
ContentSchema.index({ sessionId: 1, order: 1 });
ContentSchema.index({ courseId: 1, contentType: 1 });
ContentSchema.index({ title: "text", description: "text" });

ContentSchema.pre("validate", function (next) {
  switch (this.contentType) {
    case "video":
      if (!this.payload?.videoUrl) {
        return next(new Error("videoUrl is required for video content"));
      }
      break;

    case "pdf":
      if (!this.payload?.fileUrl) {
        return next(new Error("fileUrl is required for pdf content"));
      }
      break;

    case "audio":
      if (!this.payload?.audioUrl) {
        return next(new Error("audioUrl is required for audio content"));
      }
      break;

    case "link":
      if (!this.payload?.linkUrl) {
        return next(new Error("linkUrl is required for link content"));
      }
      break;

    case "text":
      if (!this.payload?.textContent) {
        return next(new Error("textContent is required for text content"));
      }
      break;

    case "quiz":
      if (!this.payload?.questions || this.payload.questions.length === 0) {
        return next(new Error("questions are required for quiz content"));
      }
      break;

    case "assignment":
      if (!this.payload?.assignment) {
        return next(new Error("assignment details are required for assignment content"));
      }
      if (!this.payload.assignment.dueDate) {
        return next(new Error("dueDate is required for assignment content"));
      }
      break;

    default:
      return next(new Error("Invalid contentType"));
  }

  next();
});

const ContentModel =model('Content', ContentSchema);
export default ContentModel
