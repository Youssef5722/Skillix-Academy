// controllers/user.controller.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import UserModel from '../../../database/models/user.model.js';
import { signAccess, signRefresh } from '../../utils/tokenGeneration.js';
import { setRefreshTokenCookie } from '../../utils/cookies.js';
import { catchAsyncError } from '../../utils/catchAsyncError.js';
import { AppError } from '../../utils/appError.js';
import { sendEmail } from '../../email/nodemailer.js';
import util from 'util';

export const register = catchAsyncError(async (req, res, next) => {
  const { name, email, password, role, profilePicture, phone, dateOfBirth } = req.body;
  const normalizedEmail = email.toLowerCase();

  // تحقق من البريد الإلكتروني إذا كان الدور هو "admin"
  if (role === 'admin' && normalizedEmail !== process.env.ADMIN_EMAIL) {
    return next(new AppError("Unauthorized email admin account", 403));
  }

  const existing = await UserModel.findOne({ email: normalizedEmail });
  if (existing) return next(new AppError("Email already exists", 409));

  const hashed = await bcrypt.hash(password, 12);

  const user = await UserModel.create({
    name,
    email: normalizedEmail,
    password: hashed,
    role: role || 'student',
    profilePicture: "",
    phone,
    dateOfBirth
  });

  if (process.env.NODE_ENV !== 'test') {
    sendEmail({ email });
  }

  const accessToken = signAccess(user._id,user.role);
  const refreshToken = signRefresh(user._id);

  user.refreshToken = refreshToken;
  await user.save();

  setRefreshTokenCookie(res, refreshToken);

  return res.status(201).json({
    success: true,
    data: {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth
      }
    }
  });
});


export const verify = catchAsyncError(async (req,res,next)=>{    
    let {emailToken} = req.params
    jwt.verify(emailToken,process.env.JWT_SECRET,async (err,decoded)=>{
      if(err) return next(new AppError('Invalid email token', 401));
        let email=decoded.email
        await UserModel.findOneAndUpdate({ email },{emailVerified:true})
        return res.status(200).json({ success: true, data: null })
      })
})



export const login = catchAsyncError(async (req, res ,next) => {
    const { email, password } = req.body;
    const user = await UserModel.findOne({ email: email.toLowerCase() });

    // Guard 1 — no account with this email
    if (!user) return next(new AppError('No account found with this email', 404));

    // Guard 2 — wrong password
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) return next(new AppError('Incorrect password', 401));

    // Guard 3 — email not yet verified
    if (!user.emailVerified) return next(new AppError('Please verify your email before logging in', 403));

    // ✅ All checks passed — issue tokens
    const accessToken = signAccess(user._id, user.role);
    const refreshToken = signRefresh(user._id);

    user.refreshToken = refreshToken;
    await user.save();

    setRefreshTokenCookie(res, refreshToken);

    // Sprint 4 — write lastLogin on successful authentication
    await UserModel.findByIdAndUpdate(user._id, { lastLogin: Date.now() });

    return res.status(200).json({
      success: true,
      data: {
        accessToken,
        user: { id: user._id, name: user.name, email: user.email, role: user.role }
      }
    });
})
const verifyJwt = util.promisify(jwt.verify);

export const refresh = catchAsyncError(async (req, res, next) => {
  const token = req.cookies?.refreshToken;
  if (!token) return next(new AppError('No refresh token provided', 401));

  let decoded;
  try {
    decoded = await verifyJwt(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    return next(new AppError('Invalid refresh token', 401));
  }

  const user = await UserModel.findById(decoded.id);
  if (!user || user.refreshToken !== token) {
    return next(new AppError('Refresh token mismatch', 403));
  }

  const accessToken = signAccess(user._id,user.role);
  return res.status(200).json({ success: true, data: { accessToken } });
});

export const logout = catchAsyncError(async (req, res, next) => {
  const token = req.cookies?.refreshToken;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      if (decoded?.id) {
        const user = await UserModel.findById(decoded.id);
        if (user) {
          user.refreshToken = null;
          await user.save();
        }
      }
    } catch (e) {
      // إذا كان التوكن غير صالح أو منتهي، تجاهل الخطأ ولا توقف العملية
    }
  }

  res.clearCookie('refreshToken', { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
  return res.status(200).json({ success: true, data: null });
})
export const getMe = catchAsyncError(async (req, res,next) => {
    // req.user must be set by auth middleware
    const user = await UserModel.findById(req.user.id)
    .select('-password -refreshToken');
    if (!user) return next(new AppError('User not found', 404));
    return res.status(200).json({ success: true, data: { user } });
})
export const getAllUsers = catchAsyncError(async (req, res, next) => {
    const users = await UserModel.find().select('-password -refreshToken');
    return res.status(200).json({ success: true, data: { users } });
});
export const getUserById = catchAsyncError(async (req, res, next) => {
    const user = await UserModel.findById(req.params.id).select('-password -refreshToken');
    if (!user) return next(new AppError('User not found', 404));
    return res.status(200).json({ success: true, data: { user } });
});

export const updateUser = catchAsyncError(async (req, res, next) => {
  const { name, phone, email, password, currentPassword ,profilePicture } = req.body;
  const userId = req.user.id;

  const user = await UserModel.findById(userId);
  if (!user) return next(new AppError('User not found', 404));

  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (req.file) {
    user.profilePicture = `/uploads/${req.file.filename}`;
  }

  // تعديل البريد الإلكتروني مع إرسال إيميل تأكيد وتحديث emailVerified
if (email && email !== user.email) {
    const existingUser  = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser ) {
        return next(new AppError('Email already in use', 400));
    }
    user.email = email.toLowerCase();
    user.emailVerified = false;
    await sendEmail({ email: user.email });
}
  // تعديل كلمة المرور إذا تم إرسالها
  if (password) {
    const { currentPassword } = req.body;
    if (!currentPassword) {
      return next(new AppError('Current password is required to set a new password', 400));
    }
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return next(new AppError('Current password is incorrect', 400));
    }
    user.password = await bcrypt.hash(password, 12);
  }

  await user.save();

  return res.status(200).json({
    success: true,
    data: {
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        profilePicture: user.profilePicture
      }
    }
  });
});

export const deleteUserByAdmin = catchAsyncError(async (req, res, next) => {
  const userId = req.params.id;

  const user = await UserModel.findById(userId);
  if (!user) return next(new AppError('User not found', 404));

  await UserModel.findByIdAndDelete(userId);

  return res.status(200).json({ success: true, data: null });
});
export const deleteUser = catchAsyncError(async (req, res, next) => {
  const userId = req.user.id;

  const user = await UserModel.findById(userId);
  if (!user) return next(new AppError('User not found', 404));

  await UserModel.findByIdAndDelete(userId);

  return res.status(200).json({ success: true, data: null });
});