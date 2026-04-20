// middlewares/validation.js
export const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,   // يرجع كل الأخطاء مش أول خطأ فقط
      stripUnknown: true   // يحذف أي قيم مش معرفة في الـ schema
    });

    if (error) {
      return res.status(400).json({
        success: false,
        errors: error.details.map(d => ({
          message: d.message,
          path: d.path.join('.')
        }))
      });
    }

    // ✅ نكتب الـ value عشان نستفيد من الـ defaults
    Object.assign(req[property], value);
    next();
  };
};
