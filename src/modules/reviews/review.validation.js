import Joi from 'joi';

export const createReviewSchema = Joi.object({
  courseId: Joi.string().hex().length(24).required().messages({
    'string.hex': 'courseId must be a valid MongoDB ObjectId',
    'any.required': 'courseId is required'
  }),
  rating: Joi.number().integer().min(1).max(5).required().messages({
    'number.base': 'rating must be a number',
    'number.min': 'rating must be at least 1',
    'number.max': 'rating must be at most 5',
    'any.required': 'rating is required'
  }),
  review: Joi.string().max(1000).optional().allow('')
});
