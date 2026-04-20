import Joi from 'joi';
import DOMPurify from 'isomorphic-dompurify';

// Helper function to sanitize string inputs
const sanitizeString = (value) => {
  return DOMPurify.sanitize(value);
};

// Helper function to sanitize array of strings
const sanitizeArray = (array) => {
  return array.map(item => DOMPurify.sanitize(item));
};

// Base session schema for common fields
const baseSessionSchema = {
  monthId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'Month ID must be a valid MongoDB ObjectId',
      'string.length': 'Month ID must be 24 characters',
      'any.required': 'Month ID is required'
    }),
  levelId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'Level ID must be a valid MongoDB ObjectId',
      'string.length': 'Level ID must be 24 characters',
      'any.required': 'Level ID is required'
    }),
  courseId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'Course ID must be a valid MongoDB ObjectId',
      'string.length': 'Course ID must be 24 characters',
      'any.required': 'Course ID is required'
    }),
  sessionNumber: Joi.number().integer().min(1).max(8).required()
    .messages({
      'number.base': 'Session number must be a number',
      'number.integer': 'Session number must be an integer',
      'number.min': 'Session number must be at least 1',
      'number.max': 'Session number must be at most 8',
      'any.required': 'Session number is required'
    }),
  title: Joi.string().min(3).max(200).required()
    .custom((value) => sanitizeString(value))
    .messages({
      'string.base': 'Title must be a string',
      'string.empty': 'Title cannot be empty',
      'string.min': 'Title must be at least 3 characters',
      'string.max': 'Title cannot exceed 200 characters',
      'any.required': 'Title is required'
    }),
  description: Joi.string().min(10).max(1000).optional()
    .custom((value) => sanitizeString(value))
    .messages({
      'string.base': 'Description must be a string',
      'string.min': 'Description must be at least 10 characters',
      'string.max': 'Description cannot exceed 1000 characters'
    }),
  objectives: Joi.array().items(
    Joi.string().min(5).max(200).custom((value) => sanitizeString(value))
  ).optional()
    .messages({
      'array.base': 'Objectives must be an array',
      'string.min': 'Each objective must be at least 5 characters',
      'string.max': 'Each objective cannot exceed 200 characters'
    }),
  order: Joi.number().integer().min(1).max(8).optional()
    .messages({
      'number.base': 'Order must be a number',
      'number.integer': 'Order must be an integer',
      'number.min': 'Order must be at least 0'
    }),
  duration: Joi.number().integer().min(0).optional()
    .messages({
      'number.base': 'Duration must be a number',
      'number.integer': 'Duration must be an integer',
      'number.min': 'Duration must be at least 0'
    }),
  isActive: Joi.boolean().optional()
    .messages({
      'boolean.base': 'Is active must be a boolean'
    }),
  scheduledDate: Joi.date().optional()
    .messages({
      'date.base': 'Scheduled date must be a valid date'
    }),
  isLive: Joi.boolean().optional()
    .messages({
      'boolean.base': 'Is live must be a boolean'
    })
};

// Create session validation schema
export const createSessionValidation = Joi.object({
  ...baseSessionSchema,
  description: baseSessionSchema.description.required(),
  objectives: baseSessionSchema.objectives.required(),
  order: baseSessionSchema.order.required(),
  duration: baseSessionSchema.duration.required()
});

// Update session validation schema
export const updateSessionValidation = Joi.object({
  title: baseSessionSchema.title.optional(),
  description: baseSessionSchema.description.optional(),
  objectives: baseSessionSchema.objectives.optional(),
  order: baseSessionSchema.order.optional(),
  duration: baseSessionSchema.duration.optional(),
  isActive: baseSessionSchema.isActive.optional(),
  scheduledDate: baseSessionSchema.scheduledDate.optional(),
  isLive: baseSessionSchema.isLive.optional()
}).min(1); // At least one field must be provided

// Get sessions by month validation
export const getSessionsByMonthValidation = Joi.object({
  monthId: baseSessionSchema.monthId.required()
});

// Get sessions by level validation
export const getSessionsByLevelValidation = Joi.object({
  levelId: baseSessionSchema.levelId.required()
});

// Get sessions by course validation
export const getSessionsByCourseValidation = Joi.object({
  courseId: baseSessionSchema.courseId.required()
});

// Get session by ID validation
export const getSessionByIdValidation = Joi.object({
  id: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'Session ID must be a valid MongoDB ObjectId',
      'string.length': 'Session ID must be 24 characters',
      'any.required': 'Session ID is required'
    })
});

// Delete session validation
export const deleteSessionValidation = Joi.object({
  id: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'Session ID must be a valid MongoDB ObjectId',
      'string.length': 'Session ID must be 24 characters',
      'any.required': 'Session ID is required'
    })
});

// Query parameters validation for listing sessions
export const listSessionsQueryValidation = Joi.object({
  page: Joi.number().integer().min(1).optional()
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number().integer().min(1).max(100).optional()
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  sortBy: Joi.string().valid('sessionNumber', 'order', 'createdAt', 'updatedAt').optional()
    .messages({
      'string.base': 'Sort by must be a string',
      'any.only': 'Sort by must be one of: sessionNumber, order, createdAt, updatedAt'
    }),
  sortOrder: Joi.string().valid('asc', 'desc').optional()
    .messages({
      'string.base': 'Sort order must be a string',
      'any.only': 'Sort order must be either asc or desc'
    }),
  isActive: Joi.boolean().optional()
    .messages({
      'boolean.base': 'Is active must be a boolean'
    })
});

// Export all validation schemas
export default {
  createSessionValidation,
  updateSessionValidation,
  getSessionsByMonthValidation,
  getSessionsByLevelValidation,
  getSessionsByCourseValidation,
  getSessionByIdValidation,
  deleteSessionValidation,
  listSessionsQueryValidation
};