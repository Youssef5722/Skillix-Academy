// middleware/auth.middleware.js
import jwt from 'jsonwebtoken';
import UserModel from '../../database/models/user.model.js';
import { AppError } from '../utils/appError.js';
import { catchAsyncError } from '../utils/catchAsyncError.js';
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return next(new AppError('Not authorized', 401));
    
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await UserModel.findById(decoded.id).select('-password -refreshToken');
    if (!user) return next(new AppError('User not found', 404));
    if (!user.isActive) return next(new AppError('User not found', 404));
    req.user = user;
    return next();
  } catch (err) {
    return next(new AppError('Not authorized', 401));
  }
};

export const adminOnly = catchAsyncError(async (req, res, next) => {
  // تحقق من وجود التوكن وصحته
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new AppError('Not authorized', 401));
  const token = header.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Not authorized', 401));
  }
  // جلب المستخدم والتحقق من الدور
  const user = await UserModel.findById(decoded.id);
  if (!user || !user.isActive) return next(new AppError('User not found', 404));
  if (user.role !== 'admin') return next(new AppError('Admin only', 403));
  req.user = user;
  return next();
});