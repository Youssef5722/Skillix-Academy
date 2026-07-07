// __tests__/security/inputValidation.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse } from '../setup/helpers.js';
import UserModel from '../../database/models/user.model.js';

describe('Security — Input Validation', () => {
  beforeEach(async () => {
    await clearAllCollections();
  });

  it('POST /register with XSS in name — not stored as-is or sanitized', async () => {
    const xssPayload = '<script>alert(1)</script>BadUser';
    
    const res = await request(app).post('/api/v1/user/register').send({
      name: xssPayload,
      email: 'xss@test.com',
      password: 'Password123!',
      role: 'student',
      phone: '01012345678',
      dateOfBirth: '1990-01-01'
    });

    if (res.status === 201) {
      // If it allowed it, it must have sanitized it
      const user = await UserModel.findOne({ email: 'xss@test.com' });
      expect(user.name).not.toContain('<script>');
    } else {
      // Otherwise it must have rejected it
      expect(res.status).toBe(400); // 400 for validation or other error
    }
  });

  it('POST /course with missing required fields — 422/400', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    const res = await request(app)
      .post('/api/v1/course')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Incomplete Course' }); // Missing slug, price, category, etc.

    expect([422, 400]).toContain(res.status); // Validation error
  });

  it('POST /reviews with rating=6 — 422/400', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id, rating: 6, review: 'Too good' });

    expect([422, 400]).toContain(res.status); // Validation should reject rating > 5
  });

  it('PUT /settings/:key with invalid category — 422/400', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    const res = await request(app)
      .put('/api/v1/settings/test_key')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: '123', category: 'invalid_category_xyz' });

    expect([422, 400]).toContain(res.status); // Assuming category enum validation exists
  });

  it('POST /progress with progress=150 — 422/400', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const res = await request(app)
      .post('/api/v1/progress')
      .set('Authorization', `Bearer ${token}`)
      .send({
        contentId: '507f1f77bcf86cd799439011',
        sessionId: '507f1f77bcf86cd799439012',
        courseId: '507f1f77bcf86cd799439013',
        status: 'completed',
        progress: 150
      });

    expect([422, 400]).toContain(res.status); // Should reject > 100
  });

  it('MongoDB injection attempt in params — handled safely', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    // Injection attempt using NoSQL object injection: { "$ne": "fake" }
    // Supertest allows passing objects if we url-encode them or use string, but let's just pass a string that tries to inject
    
    // We send an invalid ObjectId which Mongoose will cast error on, preventing injection
    const res = await request(app)
      .get('/api/v1/course/{"$ne":"fake"}')
      .set('Authorization', `Bearer ${token}`);

    expect([400, 404, 500]).toContain(res.status); // Should fail validation or cast, not execute a query
  });
});
