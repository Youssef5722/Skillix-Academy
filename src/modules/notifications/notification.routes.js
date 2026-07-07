import express from 'express';
import { protect, adminOnly } from '../../middlewares/auth.js';
import {
  getMyNotifications,
  markAllAsRead,
  markAsRead,
  deleteNotification,
  sendBulkNotification
} from './notification.controller.js';

const notificationRouter = express.Router();

// IMPORTANT: /read-all MUST be registered BEFORE /:id/read to avoid route conflict
/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: Get my notifications
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of notifications
 */
notificationRouter.get('/', protect, getMyNotifications);

/**
 * @swagger
 * /notifications/read-all:
 *   patch:
 *     summary: Mark all notifications as read
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
 */
notificationRouter.patch('/read-all', protect, markAllAsRead);

/**
 * @swagger
 * /notifications/{id}/read:
 *   patch:
 *     summary: Mark a notification as read
 *     tags: [Notifications]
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
 *         description: Notification marked as read
 */
notificationRouter.patch('/:id/read', protect, markAsRead);

/**
 * @swagger
 * /notifications/{id}:
 *   delete:
 *     summary: Delete a notification
 *     tags: [Notifications]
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
 *         description: Notification deleted
 */
notificationRouter.delete('/:id', protect, deleteNotification);

/**
 * @swagger
 * /notifications/admin/bulk:
 *   post:
 *     summary: Send bulk notification (Admin only)
 *     tags: [Notifications]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, message, recipientId]
 *             properties:
 *               title:
 *                 type: string
 *                 example: System Update
 *               message:
 *                 type: string
 *                 example: Platform will be down for maintenance
 *               recipientId:
 *                 type: string
 *                 example: all
 *     responses:
 *       201:
 *         description: Bulk notification sent
 */
notificationRouter.post('/admin/bulk', protect, adminOnly, sendBulkNotification);

export default notificationRouter;
