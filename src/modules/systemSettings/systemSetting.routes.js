import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validation.js';
import { upsertSettingSchema } from './systemSetting.validation.js';
import {
  getPublicSettings,
  getAllSettings,
  getSetting,
  upsertSetting,
  deleteSetting
} from './systemSetting.controller.js';

const systemSettingRouter = express.Router();

// IMPORTANT: /public MUST be registered BEFORE /:key to avoid route conflict
/**
 * @swagger
 * /settings/public:
 *   get:
 *     summary: Get public system settings
 *     tags: [Settings]
 *     security: []
 *     responses:
 *       200:
 *         description: Public settings
 */
systemSettingRouter.get('/public', getPublicSettings);

/**
 * @swagger
 * /settings:
 *   get:
 *     summary: Get all system settings (Admin only)
 *     tags: [Settings]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of all settings
 */
systemSettingRouter.get('/', protect, adminOnly, getAllSettings);

/**
 * @swagger
 * /settings/{key}:
 *   get:
 *     summary: Get setting by key (Admin only)
 *     tags: [Settings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Setting details
 */
systemSettingRouter.get('/:key', protect, adminOnly, getSetting);

/**
 * @swagger
 * /settings/{key}:
 *   put:
 *     summary: Create or update setting (Admin only)
 *     tags: [Settings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [value]
 *             properties:
 *               value:
 *                 type: string
 *                 example: {"theme": "dark"}
 *               description:
 *                 type: string
 *                 example: Theme setting
 *               category:
 *                 type: string
 *                 example: general
 *     responses:
 *       200:
 *         description: Setting updated
 */
systemSettingRouter.put('/:key', protect, adminOnly, validate(upsertSettingSchema), upsertSetting);

/**
 * @swagger
 * /settings/{key}:
 *   delete:
 *     summary: Delete a setting (Admin only)
 *     tags: [Settings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Setting deleted
 */
systemSettingRouter.delete('/:key', protect, adminOnly, deleteSetting);

export default systemSettingRouter;
