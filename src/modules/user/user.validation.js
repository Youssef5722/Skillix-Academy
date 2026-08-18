import Joi from 'joi';
import DOMPurify from 'isomorphic-dompurify';
// Regular expressions
const phoneRegex = /^01[0-2,5]{1}[0-9]{8}$/; // مثال لمصر: 01xxxxxxxxx
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/; // 8+ أحرف، حرف ورقم على الأقل

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).custom((value, helpers) => {
    const clean = DOMPurify.sanitize(value);
    return clean;
  }).required(),
  email: Joi.string().email().lowercase().trim().required(),
  password: Joi.string().pattern(passwordRegex)
    .required()
    .messages({
      'string.pattern.base': 'Password must be at least 8 characters, include letters and numbers'
    }),
  role: Joi.string().valid('admin', 'student').required(),
  phone: Joi.string().pattern(phoneRegex)
    .required()
    .messages({
      'string.pattern.base': 'Phone must be a valid Egyptian number (01xxxxxxxxx)'
    }),
  dateOfBirth: Joi.date().less('now').required()
});
export const updateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).custom((value, helpers) => {
    const clean = DOMPurify.sanitize(value);
    return clean;
  }).optional(),
  email: Joi.string().email().lowercase().trim().optional(),
  password: Joi.string().pattern(passwordRegex)
    .optional()
    .messages({
      'string.pattern.base': 'Password must be at least 8 characters, include letters and numbers'
    }),
  currentPassword: Joi.string().optional(),
  role: Joi.string().valid('admin', 'student'),
  profilePicture : Joi.string().uri().allow('', null),
  phone: Joi.string().pattern(phoneRegex)
    .optional()
    .messages({
      'string.pattern.base': 'Phone must be a valid Egyptian number (01xxxxxxxxx)'
    }),
  dateOfBirth: Joi.date().less('now').optional()
});

export const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required(),
  password: Joi.string().required()
});