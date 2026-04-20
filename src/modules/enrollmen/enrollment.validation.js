import Joi from 'joi';

// فالديشن طلب الاشتراك الجديد
export const requestEnrollmentSchema = Joi.object({
	courseId: Joi.string().hex().length(24).required()
		.messages({
			'string.hex': 'CourseId must be a valid ObjectId',
			'string.length': 'CourseId must be 24 characters long',
			'any.required': 'CourseId is required'
		}),
});

// فالديشن تحديث الطلب (مثلاً بيانات الدفع)
export const updateEnrollmentSchema = Joi.object({
	payment: Joi.object({
		amount: Joi.number().min(0),
		currency: Joi.string().max(10),
		paymentMethod: Joi.string().max(30),
		transactionId: Joi.string().max(100),
		screenshotUrl: Joi.string().uri().allow('', null),
		status: Joi.string().valid('pending','completed','failed','refunded')
	}).optional(),
});

// فالديشن إلغاء الطلب
export const cancelEnrollmentSchema = Joi.object({
	id: Joi.string().hex().length(24).required()
		.messages({
			'string.hex': 'EnrollmentId must be a valid ObjectId',
			'string.length': 'EnrollmentId must be 24 characters long',
			'any.required': 'EnrollmentId is required'
		})
});

// فالديشن الموافقة/الرفض
export const approveOrRejectEnrollmentSchema = Joi.object({
	id: Joi.string().hex().length(24).required()
		.messages({
			'string.hex': 'EnrollmentId must be a valid ObjectId',
			'string.length': 'EnrollmentId must be 24 characters long',
			'any.required': 'EnrollmentId is required'
		})
});
