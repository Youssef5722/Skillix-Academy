import Joi from 'joi';

export const upsertSettingSchema = Joi.object({
  value: Joi.required().messages({
    'any.required': 'value is required'
  }),
  category: Joi.string()
    .valid('general', 'payment', 'email', 'security', 'other')
    .optional(),
  description: Joi.string().optional().allow(''),
  isPublic: Joi.boolean().optional()  // accepted in body but model ignores it (no isPublic field)
});
