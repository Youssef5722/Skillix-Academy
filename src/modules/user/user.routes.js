// routes/user.routes.js
import express from 'express';
import {register,login,refresh,logout,getMe, verify, updateUser,
    getAllUsers, deleteUserByAdmin, deleteUser, getUserById} from './user.controller.js';
import loginLimiter from '../../middlewares/rateLimit.js';
import { adminOnly, protect } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { loginSchema, registerSchema, updateSchema } from './user.validation.js';
import upload from '../../middlewares/upload.js';

const userRouter = express.Router();
/**
 * @swagger
 * /user/register:
 *   post:
 *     summary: Register a new student account
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role, phone, dateOfBirth]
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 example: student@example.com
 *               password:
 *                 type: string
 *                 example: Password123!
 *               role:
 *                 type: string
 *                 example: student
 *               phone:
 *                 type: string
 *                 example: 01012345678
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 example: 2000-01-01
 *     responses:
 *       201:
 *         description: Registration successful
 *       400:
 *         description: Validation error
 */
userRouter.post('/register',validate(registerSchema), register);

/**
 * @swagger
 * /user/verify/{emailToken}:
 *   get:
 *     summary: Verify email using token
 *     tags: [Auth]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: emailToken
 *         required: true
 *         schema:
 *           type: string
 *         example: "abc123token"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid or expired token
 */
userRouter.get('/verify/:emailToken',verify)

/**
 * @swagger
 * /user/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: student@example.com
 *               password:
 *                 type: string
 *                 example: Password123!
 *     responses:
 *       200:
 *         description: Login successful — returns access token
 *       400:
 *         description: Invalid credentials
 *       401:
 *         description: Email not verified
 *       429:
 *         description: Too many login attempts
 */
userRouter.post('/login',loginLimiter,validate(loginSchema), login);

/**
 * @swagger
 * /user/refresh:
 *   get:
 *     summary: Refresh access token
 *     tags: [Auth]
 *     security: []
 *     responses:
 *       200:
 *         description: Token refreshed
 *       401:
 *         description: Invalid refresh token
 */
userRouter.get('/refresh', refresh);

/**
 * @swagger
 * /user/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Auth]
 *     security: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
userRouter.post('/logout', protect, logout);

/**
 * @swagger
 * /user/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Current user data
 *       401:
 *         description: Not authorized
 */
userRouter.get('/me', protect, getMe);

/**
 * @swagger
 * /user/users:
 *   get:
 *     summary: Get all users (Admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of all users
 *       403:
 *         description: Forbidden
 */
userRouter.get('/users', protect, adminOnly, getAllUsers);

/**
 * @swagger
 * /user/{id}:
 *   get:
 *     summary: Get user by ID (Admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User data
 *       404:
 *         description: User not found
 */
userRouter.get('/:id', protect, adminOnly, getUserById);

/**
 * @swagger
 * /user:
 *   put:
 *     summary: Update current user profile
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe Updated
 *               email:
 *                 type: string
 *                 example: newemail@example.com
 *               phone:
 *                 type: string
 *                 example: 01012345679
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 example: 1995-05-05
 *     responses:
 *       200:
 *         description: User updated successfully
 */
userRouter.put('/', protect, upload.single('profilePicture'), validate(updateSchema), updateUser);

/**
 * @swagger
 * /user/{id}:
 *   delete:
 *     summary: Delete user by ID (Admin only)
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User deleted
 */
userRouter.delete('/:id', protect, adminOnly, deleteUserByAdmin);

/**
 * @swagger
 * /user:
 *   delete:
 *     summary: Delete current user profile
 *     tags: [Auth]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Account deleted
 */
userRouter.delete('/', protect, deleteUser);

export default userRouter;
