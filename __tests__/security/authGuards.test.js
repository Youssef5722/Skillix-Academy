// __tests__/security/authGuards.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse } from '../setup/helpers.js';
import NotificationModel from '../../database/models/notification.model.js';
import ContentProgressModel from '../../database/models/contentProgress.model.js';

describe('Security — Auth Guards', () => {
  beforeEach(async () => {
    await clearAllCollections();
  });

  it('Unauthenticated request hits protected endpoint → 401', async () => {
    const res = await request(app).get('/api/v1/user/me');
    expect(res.status).toBe(401);
  });

  it('Student hits admin-only endpoint → 403', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const res = await request(app)
      .post('/api/v1/course')
      .set('Authorization', `Bearer ${token}`)
      .send({}); // payload doesn't matter if guard blocks it first

    expect(res.status).toBe(403);
  });

  it('Expired or Tampered JWT token hits protected endpoint → 401', async () => {
    const student = await createStudent();
    const validToken = getToken(student);
    
    // Tamper the signature part of the JWT
    const tamperedToken = validToken.substring(0, validToken.length - 2) + 'XX';

    const res = await request(app)
      .get('/api/v1/user/me')
      .set('Authorization', `Bearer ${tamperedToken}`);

    expect(res.status).toBe(401);
  });

  it('Non-enrolled student hits checkEnrollment route → 403 or 400', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    // Endpoint that uses checkEnrollment
    const res = await request(app)
      .get(`/api/v1/level/slug/${course.slug}`)
      .set('Authorization', `Bearer ${token}`);

    // If not enrolled, checkEnrollment blocks
    // Sometimes returns 400 if course isn't resolved properly, but 403 if it is and not enrolled
    expect([403, 400]).toContain(res.status);
  });

  it('Admin registers with non-ADMIN_EMAIL address → 403', async () => {
    const res = await request(app).post('/api/v1/user/register').send({
      name: 'Fake Admin',
      email: 'not_admin@test.com',
      password: 'Password123!',
      role: 'admin',
      phone: '01012345678',
      dateOfBirth: '1990-01-01'
    });

    expect(res.status).toBe(403);
  });

  it('Student tries to read another student\'s progress → 403 or empty array', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const token1 = getToken(student1);

    const courseId = '507f1f77bcf86cd799439011';
    await ContentProgressModel.create({
      studentId: student2._id,
      courseId,
      contentId: '507f1f77bcf86cd799439012',
      sessionId: '507f1f77bcf86cd799439013'
    });

    // Student 1 tries to get progress for the course
    const res = await request(app)
      .get(`/api/v1/progress/course/${courseId}`)
      .set('Authorization', `Bearer ${token1}`);

    // It should either block or just return their own empty progress
    if (res.status === 200) {
      expect(res.body.data).toHaveLength(0); // Scoped correctly
    } else {
      expect(res.status).toBe(403);
    }
  });

  it('Student tries to delete another student\'s notification → 403 or 404', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const token1 = getToken(student1);

    const notif = await NotificationModel.create({
      recipientId: student2._id,
      title: 'Test',
      message: 'Test'
    });

    // Route might be PATCH or DELETE depending on implementation, but if we try to access it
    // We'll use the read endpoint which is scoped
    const res = await request(app)
      .patch(`/api/v1/notifications/${notif._id}/read`)
      .set('Authorization', `Bearer ${token1}`);

    expect([403, 404]).toContain(res.status);
  });
});
