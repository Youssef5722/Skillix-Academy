// __tests__/integration/contentProgress.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse } from '../setup/helpers.js';
import ContentProgressModel from '../../database/models/contentProgress.model.js';

describe('ContentProgress — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
    await ContentProgressModel.deleteMany({});
  });

  const validProgressPayload = {
    contentId: '507f1f77bcf86cd799439011',
    sessionId: '507f1f77bcf86cd799439012',
    courseId: '507f1f77bcf86cd799439013',
    status: 'completed',
    progress: 100
  };

  it('POST /api/v1/progress — creates new record → 200', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const res = await request(app)
      .post('/api/v1/progress')
      .set('Authorization', `Bearer ${token}`)
      .send(validProgressPayload);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const progressInDb = await ContentProgressModel.findOne({
      studentId: student._id,
      contentId: validProgressPayload.contentId
    });
    expect(progressInDb).not.toBeNull();
    expect(progressInDb.status).toBe('completed');
  });

  it('POST /api/v1/progress — saves sessionId correctly if provided', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const res = await request(app)
      .post('/api/v1/progress')
      .set('Authorization', `Bearer ${token}`)
      .send(validProgressPayload);

    expect(res.status).toBe(200);

    const progressInDb = await ContentProgressModel.findOne({
      studentId: student._id,
      contentId: validProgressPayload.contentId
    });
    
    expect(progressInDb).not.toBeNull();
    expect(progressInDb.sessionId.toString()).toBe(validProgressPayload.sessionId);
  });


  it('POST /api/v1/progress — same contentId updates (upsert) → 200', async () => {
    const student = await createStudent();
    const token = getToken(student);

    // Create initially
    await request(app)
      .post('/api/v1/progress')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validProgressPayload, status: 'in_progress', progress: 50 });

    // Update (Upsert)
    const res = await request(app)
      .post('/api/v1/progress')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validProgressPayload, status: 'completed', progress: 100 });

    expect(res.status).toBe(200);

    const records = await ContentProgressModel.find({ studentId: student._id });
    expect(records.length).toBe(1);
    expect(records[0].progress).toBe(100);
  });

  it('GET /api/v1/progress/course/:id — student sees only own → 200', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const token1 = getToken(student1);

    const courseId = '507f1f77bcf86cd799439013';

    await ContentProgressModel.create({ ...validProgressPayload, studentId: student1._id, courseId });
    await ContentProgressModel.create({ ...validProgressPayload, studentId: student2._id, courseId });

    const res = await request(app)
      .get(`/api/v1/progress/course/${courseId}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].studentId.toString()).toBe(student1._id.toString());
  });

  it('GET /api/v1/progress/admin/course/:id — admin sees all → 200', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const admin = await createAdmin();
    const adminToken = getToken(admin);

    const courseId = '507f1f77bcf86cd799439013';

    await ContentProgressModel.create({ ...validProgressPayload, studentId: student1._id, courseId });
    await ContentProgressModel.create({ ...validProgressPayload, studentId: student2._id, courseId });

    const res = await request(app)
      .get(`/api/v1/progress/admin/course/${courseId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('GET /api/v1/progress/admin/course/:id — student blocked → 403', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const courseId = '507f1f77bcf86cd799439013';

    const res = await request(app)
      .get(`/api/v1/progress/admin/course/${courseId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
