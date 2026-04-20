import Joi from 'joi';

// ✅ Question Schema
const QuestionSchema = Joi.object({
  questionId: Joi.string().optional(),
  question: Joi.string().required(),
  type: Joi.string().valid('multiple_choice', 'true_false', 'essay').default('multiple_choice'),
  options: Joi.array().items(Joi.string()).optional(),
  correctAnswer: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).required(),
  points: Joi.number().default(1)
});

// ✅ Assignment Schema
const AssignmentSchema = Joi.object({
  instructions: Joi.string().required(),
  dueDate: Joi.date().optional(),
  maxScore: Joi.number().required(),
  submissionType: Joi.string().valid('file', 'text', 'url').default('file')
});

// ✅ Generic Payload Schema (base)
const BasePayloadSchema = Joi.object({
  // Video
  videoUrl: Joi.string().uri().optional(),
  videoDuration: Joi.number().optional(),
  videoQuality: Joi.array().items(Joi.string()).optional(),
  subtitleUrl: Joi.string().uri().optional(),

  // File (PDF, etc.)
  fileUrl: Joi.string().uri().optional(),
  fileName: Joi.string().optional(),
  fileSize: Joi.number().optional(),
  pageCount: Joi.number().optional(),

  // Audio
  audioUrl: Joi.string().uri().optional(),
  audioDuration: Joi.number().optional(),

  // Link
  linkUrl: Joi.string().uri().optional(),
  linkType: Joi.string().optional(),

  // Text
  textContent: Joi.string().optional(),
  htmlContent: Joi.string().optional(),

  // Quiz
  questions: Joi.array().items(QuestionSchema).optional(),

  // Assignment
  assignment: AssignmentSchema.optional()
});

// ✅ Create Content Validation
export const createContentValidation = Joi.object({
  sessionId: Joi.string().hex().length(24).required(),
  monthId: Joi.string().hex().length(24).optional(),
  levelId: Joi.string().hex().length(24).optional(),
  courseId: Joi.string().hex().length(24).optional(),

  contentType: Joi.string()
    .valid('video', 'pdf', 'audio', 'link', 'text', 'quiz', 'assignment')
    .required(),

  title: Joi.string().required().min(1).max(200),
  description: Joi.string().optional().max(1000),
  order: Joi.number().integer().min(0).default(1).required(),

  // ✅ payload مرتبط بالـ contentType
  payload: Joi.alternatives().conditional('contentType', {
    switch: [
      { is: 'video', then: BasePayloadSchema.keys({ videoUrl: Joi.string().uri().required() }) },
      { is: 'pdf', then: BasePayloadSchema.keys({ fileUrl: Joi.string().uri().required() }) },
      { is: 'audio', then: BasePayloadSchema.keys({ audioUrl: Joi.string().uri().required() }) },
      { is: 'link', then: BasePayloadSchema.keys({ linkUrl: Joi.string().uri().required() }) },
      { is: 'text', then: BasePayloadSchema.keys({ textContent: Joi.string().required() }) },
      { is: 'quiz', then: BasePayloadSchema.keys({ questions: Joi.array().items(QuestionSchema).min(1).required() }) },
      { is: 'assignment', then: BasePayloadSchema.keys({ assignment: AssignmentSchema.required() }) }
    ],
    otherwise: BasePayloadSchema.optional()
  }),

  previewEnabled: Joi.boolean().default(false),
  downloadEnabled: Joi.boolean().default(false)
});

export const getAllContentValidation = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  contentType: Joi.string()
    .valid('video', 'pdf', 'audio', 'link', 'text', 'quiz', 'assignment')
    .optional(),
  sessionId: Joi.string().hex().length(24).optional(),
  sortBy: Joi.string().valid('order', 'title', 'createdAt').default('order'),
  sortOrder: Joi.string().valid('asc', 'desc').default('asc')
});
export const idParamValidation = Joi.object({
  id: Joi.string().hex().length(24).required()
});
export const sessionIdParamValidation = Joi.object({
  sessionId: Joi.string().hex().length(24).required()
});

// ✅ Update Content Validation (make all fields optional)
export const updateContentValidation = createContentValidation.fork(
  Object.keys(createContentValidation.describe().keys),
  (field) => field.optional()
);

// ✅ Search Content Validation
export const searchContentValidation = Joi.object({
  q: Joi.string().required().min(1),
  contentType: Joi.string()
    .valid('video', 'pdf', 'audio', 'link', 'text', 'quiz', 'assignment')
    .optional(),
  courseId: Joi.string().hex().length(24).optional(),
  limit: Joi.number().integer().min(1).max(100).default(10)
});
