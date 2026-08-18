import Joi from 'joi';

export const createCourseSchema = Joi.object({
  title: Joi.string().min(3).max(100).required(),
  slug: Joi.string().lowercase().trim().min(3).max(100).required(),
  description: Joi.string().allow('', null),
  thumbnail: Joi.string().uri().allow('', null),
  category: Joi.string().min(2).max(50).required(),
  difficulty: Joi.string().valid('beginner', 'intermediate', 'advanced').default('beginner'),
  price: Joi.number().min(0).default(0).required(),
  currency: Joi.string().default('EGP'),
  instructor: Joi.object({
    id: Joi.string().hex().length(24),
    name: Joi.string().allow('', null),
    bio: Joi.string().allow('', null),
    picture: Joi.string().uri().allow('', null)
  }).allow(null),
  prerequisites: Joi.array().items(Joi.string()).default([]),
  learningOutcomes: Joi.array().items(Joi.string()).default([]),
  tags: Joi.array().items(Joi.string()).default([]),
  subtitle: Joi.string().max(160).allow('', null).optional(),
  introVideoId: Joi.string().allow('', null).optional(),
  isActive: Joi.boolean().default(true).optional(),
  startDate: Joi.date()
    .iso() // يتحقق من أن التاريخ بصيغة ISO
    .min('now') // لا يسمح بتاريخ قبل اليوم
    .required()
    .messages({
      'date.base': 'Start date must be a valid date.',
      'date.format': 'Start date must be in ISO format (YYYY-MM-DD).',
      'date.min': 'Start date cannot be in the past.',
      'any.required': 'Start date is required.'
    }),
    endDate: Joi.date()
  .iso()
  .greater(Joi.ref('startDate'))
  .required()
  .messages({
    'date.base': 'End date must be a valid date.',
    'date.format': 'End date must be in ISO format (YYYY-MM-DD).',
    'date.greater': 'End date must be after start date.',
    'any.required': 'End date is required.'
  }),
    allowedDays: Joi.array()
    .items(Joi.number().integer().min(0).max(6))
    .length(2)
    .unique()
    .required()
    .messages({
      'array.length': 'You must specify exactly 2 days per week (2 days × 4 weeks = 8 sessions/month).',
      'number.base': 'يجب أن تكون أيام الأسبوع أرقاماً بين 0 و6.'
    })
});
export const updateCourseSchema = Joi.object({
  title: Joi.string().min(3).max(100).optional(),
  slug: Joi.string().lowercase().trim().min(3).max(100).optional(),
  description: Joi.string().allow('', null),
  thumbnail: Joi.string().uri().allow('', null),
  category: Joi.string().min(2).max(50).optional(),
  difficulty: Joi.string().valid('beginner', 'intermediate', 'advanced').default('beginner'),
  price: Joi.number().min(0).default(0),
  currency: Joi.string().default('EGY'),
  instructor: Joi.object({
    id: Joi.string().hex().length(24),
    name: Joi.string().allow('', null),
    bio: Joi.string().allow('', null),
    picture: Joi.string().uri().allow('', null)
  }).allow(null),
  prerequisites: Joi.array().items(Joi.string()).default([]),
  learningOutcomes: Joi.array().items(Joi.string()).default([]),
  tags: Joi.array().items(Joi.string()).default([]),
  allowedDays: Joi.array()
    .items(Joi.number().integer().min(0).max(6))
    .length(2)
    .unique()
    .optional()
    .messages({
      'array.length': 'You must specify exactly 2 days per week (2 days × 4 weeks = 8 sessions/month).',
      'number.base': 'يجب أن تكون أيام الأسبوع أرقاماً بين 0 و6.'
    }),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).optional(),
  isActive: Joi.boolean().optional(),
  subtitle: Joi.string().max(160).allow('', null).optional(),
  introVideoId: Joi.string().allow('', null).optional(),
  meta: Joi.object().optional()
});