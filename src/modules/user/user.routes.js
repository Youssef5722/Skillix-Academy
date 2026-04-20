// routes/user.routes.js
import express from 'express';
import {register,login,refresh,logout,getMe, verify, updateUser, getAllUsers, deleteUserByAdmin, deleteUser, getUserById} from './user.controller.js';
import loginLimiter from '../../middlewares/reteLimit.js';
import { adminOnly, protect } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { loginSchema, registerSchema, updateSchema } from './user.validation.js';

const userRouter = express.Router();
userRouter.post('/register',validate(registerSchema), register);
userRouter.get('/verify/:emailToken',verify)
userRouter.post('/login',loginLimiter,validate(loginSchema), login);
userRouter.get('/refresh', refresh);
userRouter.post('/logout', logout);
userRouter.get('/me', protect, getMe);
userRouter.get('/users', adminOnly, getAllUsers);
userRouter.get('/:id', adminOnly, getUserById);
userRouter.put('/', protect,validate(updateSchema), updateUser);
userRouter.delete('/:id', adminOnly, deleteUserByAdmin);
userRouter.delete('/', protect, deleteUser);

export default userRouter;
