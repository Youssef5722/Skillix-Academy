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

export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Access denied. Admins only.', 403));
  }
  next();
};