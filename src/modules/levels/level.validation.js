import Joi from 'joi';

// Schema for creating a new level
export const createLevelSchema = Joi.object({
  courseId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'courseId must be a valid ObjectId',
      'string.length': 'courseId must be 24 characters long'
    }),
  levelNumber: Joi.number().integer().min(1).required()
    .messages({
      'number.base': 'levelNumber must be a number',
      'number.integer': 'levelNumber must be an integer',
      'number.min': 'levelNumber must be greater than 0'
    }),
  title: Joi.string().min(3).max(100).required()
    .messages({
      'string.base': 'title must be a string',
      'string.empty': 'title cannot be empty',
      'string.min': 'title must be at least 3 characters',
      'string.max': 'title must be less than 100 characters'
    }),
  description: Joi.string().max(500).allow('', null)
    .messages({
      'string.base': 'description must be a string',
      'string.max': 'description must be less than 500 characters'
    }),
  objectives: Joi.array().items(
    Joi.string().min(1).max(200)
  ).default([])
    .messages({
      'array.base': 'objectives must be an array',
      'string.base': 'each objective must be a string'
    }),
  order: Joi.number().integer().min(0).default(0)
    .messages({
      'number.base': 'order must be a number',
      'number.integer': 'order must be an integer',
      'number.min': 'order must be greater than or equal to 0'
    }),
      durationMonths: Joi.number()
    .integer()
    .min(1)
    .max(12)
    .required()
    .messages({
      'number.base': 'Duration must be a valid number.',
      'number.min': 'Duration must be at least 1 month.',
      'number.max': 'Duration cannot exceed 12 months.',
      'any.required': 'Duration is required.'
    }),
});

// Schema for updating a level
export const updateLevelSchema = Joi.object({
  levelNumber: Joi.number().integer().min(1)
    .messages({
      'number.base': 'levelNumber must be a number',
      'number.integer': 'levelNumber must be an integer',
      'number.min': 'levelNumber must be greater than 0'
    }),
  title: Joi.string().min(3).max(100)
    .messages({
      'string.base': 'title must be a string',
      'string.empty': 'title cannot be empty',
      'string.min': 'title must be at least 3 characters',
      'string.max': 'title must be less than 100 characters'
    }),
  description: Joi.string().max(500).allow('', null)
    .messages({
      'string.base': 'description must be a string',
      'string.max': 'description must be less than 500 characters'
    }),
  objectives: Joi.array().items(
    Joi.string().min(1).max(200)
  ).default([])
    .messages({
      'array.base': 'objectives must be an array',
      'string.base': 'each objective must be a string'
    }),
  order: Joi.number().integer().min(0)
    .messages({
      'number.base': 'order must be a number',
      'number.integer': 'order must be an integer',
      'number.min': 'order must be greater than or equal to 0'
    }),

    isActive: Joi.boolean()
    .messages({
      'boolean.base': 'isActive يجب أن يكون true أو false'
    })
});