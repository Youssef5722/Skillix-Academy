// __tests__/integration/notifications.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken } from '../setup/helpers.js';
import NotificationModel from '../../database/models/notification.model.js';

describe('Notifications — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
    await NotificationModel.deleteMany({});
  });

  const notifPayload = {
    title: 'Welcome',
    message: 'Hello there',
    type: 'general'
  };

  it('GET /api/v1/notifications — student sees only own → 200 (scoped to recipientId)', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const token1 = getToken(student1);

    await NotificationModel.create({ ...notifPayload, recipientId: student1._id });
    await NotificationModel.create({ ...notifPayload, recipientId: student2._id });

    const res = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].recipientId.toString()).toBe(student1._id.toString());
  });

  it('GET /api/v1/notifications?unread=true — filters correctly → 200', async () => {
    const student = await createStudent();
    const token = getToken(student);

    await NotificationModel.create({ ...notifPayload, recipientId: student._id, isRead: false });
    await NotificationModel.create({ ...notifPayload, recipientId: student._id, isRead: true });

    const res = await request(app)
      .get('/api/v1/notifications?unread=true')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].isRead).toBe(false);
  });

  it('PATCH /api/v1/notifications/:id/read — marks as read → 200', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const notif = await NotificationModel.create({ ...notifPayload, recipientId: student._id, isRead: false });

    const res = await request(app)
      .patch(`/api/v1/notifications/${notif._id}/read`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    
    const updated = await NotificationModel.findById(notif._id);
    expect(updated.isRead).toBe(true);
  });

  it('PATCH /api/v1/notifications/read-all — marks all read → 200', async () => {
    const student = await createStudent();
    const token = getToken(student);

    await NotificationModel.create({ ...notifPayload, recipientId: student._id, isRead: false });
    await NotificationModel.create({ ...notifPayload, recipientId: student._id, isRead: false });

    const res = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);

    const unread = await NotificationModel.countDocuments({ recipientId: student._id, isRead: false });
    expect(unread).toBe(0);
  });

  it('Student marks another user\'s notification — blocked → 403 or 404', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const token1 = getToken(student1);

    const notif2 = await NotificationModel.create({ ...notifPayload, recipientId: student2._id, isRead: false });

    const res = await request(app)
      .patch(`/api/v1/notifications/${notif2._id}/read`)
      .set('Authorization', `Bearer ${token1}`);

    // Often 403 or 404 depending on how the query is written
    expect([403, 404]).toContain(res.status);
  });

  it('POST /api/v1/notifications/admin/bulk — admin sends to 3 → 201', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const s1 = await createStudent({ email: 's1@test.com' });
    const s2 = await createStudent({ email: 's2@test.com' });
    const s3 = await createStudent({ email: 's3@test.com' });

    const res = await request(app)
      .post('/api/v1/notifications/admin/bulk')
      .set('Authorization', `Bearer ${token}`)
      .send({
        userIds: [s1._id, s2._id, s3._id],
        title: 'Bulk Update',
        message: 'System goes down for maintenance',
        type: 'general'
      });

    expect(res.status).toBe(201);
    
    const count = await NotificationModel.countDocuments({ title: 'Bulk Update' });
    expect(count).toBe(3);
  });

  it('Notification model uses "recipientId" not "userId"', async () => {
    const student = await createStudent();
    const notif = await NotificationModel.create({ ...notifPayload, recipientId: student._id });
    expect(notif.recipientId).toBeDefined();
    expect(notif.userId).toBeUndefined();
  });
});
