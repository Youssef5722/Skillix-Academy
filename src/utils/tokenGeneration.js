// utils/authUtils.js
import  jwt  from 'jsonwebtoken';

// وظيفة إنشاء Access Token (تنتهي بعد 15 دقيقة)
const signAccess = (id,role) => jwt.sign({ id ,role }, process.env.JWT_SECRET, { expiresIn: "15m" });
const signEmail = (email) => jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: "15m" });

// وظيفة إنشاء Refresh Token (تنتهي بعد 7 أيام)
const signRefresh = (id) => jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

export { signAccess, signRefresh,signEmail};