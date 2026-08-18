import Joi from 'joi';

export const upsertProgressSchema = Joi.object({
  contentId: Joi.string().hex().length(24).required().messages({
    'string.hex': 'contentId must be a valid MongoDB ObjectId',
    'any.required': 'contentId is required'
  }),
  courseId: Joi.string().hex().length(24).required().messages({
    'string.hex': 'courseId must be a valid MongoDB ObjectId',
    'any.required': 'courseId is required'
  }),
  sessionId: Joi.string().hex().length(24).optional().messages({
    'string.hex': 'sessionId must be a valid MongoDB ObjectId'
  }),
  status: Joi.string().valid('not_started', 'in_progress', 'completed').optional(),
  progress: Joi.number().min(0).max(100).optional(),
  timeSpent: Joi.number().min(0).optional()
});
