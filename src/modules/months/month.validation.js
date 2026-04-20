import Joi from 'joi';

// Schema for creating a new month
export const createMonthSchema = Joi.object({
  levelId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'levelId must be a valid ObjectId',
      'string.length': 'levelId must be 24 characters long',
      'any.required': 'levelId is required'
    }),
  courseId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'courseId must be a valid ObjectId',
      'string.length': 'courseId must be 24 characters long',
      'any.required': 'courseId is required'
    }),
  monthNumber: Joi.number().integer().min(1).required()
    .messages({
      'number.base': 'monthNumber must be a number',
      'number.integer': 'monthNumber must be an integer',
      'number.min': 'monthNumber must be greater than 0',
      'any.required': 'monthNumber is required'
    }),
  title: Joi.string().min(3).max(100).required()
    .messages({
      'string.base': 'title must be a string',
      'string.empty': 'title cannot be empty',
      'string.min': 'title must be at least 3 characters',
      'string.max': 'title must be less than 100 characters',
      'any.required': 'title is required'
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
  startDate: Joi.date().iso()
    .messages({
      'date.base': 'startDate must be a valid date',
      'date.format': 'startDate must be in ISO format'
    }),
  endDate: Joi.date().iso().greater(Joi.ref('startDate'))
    .messages({
      'date.base': 'endDate must be a valid date',
      'date.format': 'endDate must be in ISO format',
      'date.greater': 'endDate must be greater than startDate'
    })
});

// Schema for updating a month
export const updateMonthSchema = Joi.object({
  monthNumber: Joi.number().integer().min(1)
    .messages({
      'number.base': 'monthNumber must be a number',
      'number.integer': 'monthNumber must be an integer',
      'number.min': 'monthNumber must be greater than 0'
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
      'boolean.base': 'isActive must be true or false'
    }),
  startDate: Joi.date().iso()
    .messages({
      'date.base': 'startDate must be a valid date',
      'date.format': 'startDate must be in ISO format'
    }),
  endDate: Joi.date().iso()
    .messages({
      'date.base': 'endDate must be a valid date',
      'date.format': 'endDate must be in ISO format'
    })
});

// Schema for query parameters
export const queryMonthSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1)
    .messages({
      'number.base': 'page must be a number',
      'number.integer': 'page must be an integer',
      'number.min': 'page must be greater than 0'
    }),
  limit: Joi.number().integer().min(1).max(100).default(10)
    .messages({
      'number.base': 'limit must be a number',
      'number.integer': 'limit must be an integer',
      'number.min': 'limit must be greater than 0',
      'number.max': 'limit must be less than 100'
    }),
  courseId: Joi.string().hex().length(24)
    .messages({
      'string.hex': 'courseId must be a valid ObjectId',
      'string.length': 'courseId must be 24 characters long'
    }),
  levelId: Joi.string().hex().length(24)
    .messages({
      'string.hex': 'levelId must be a valid ObjectId',
      'string.length': 'levelId must be 24 characters long'
    }),
  isActive: Joi.boolean()
    .messages({
      'boolean.base': 'isActive must be true or false'
    })
});

// Schema for params validation
export const paramsMonthSchema = Joi.object({
  id: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'id must be a valid ObjectId',
      'string.length': 'id must be 24 characters long',
      'any.required': 'id is required'
    }),
  levelId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'levelId must be a valid ObjectId',
      'string.length': 'levelId must be 24 characters long',
      'any.required': 'levelId is required'
    }),
  courseId: Joi.string().hex().length(24).required()
    .messages({
      'string.hex': 'courseId must be a valid ObjectId',
      'string.length': 'courseId must be 24 characters long',
      'any.required': 'courseId is required'
    })
});
