// __tests__/integration/month.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse, createEnrollment } from '../setup/helpers.js';
import LevelModel from '../../database/models/level.model.js';
import MonthModel from '../../database/models/month.model.js';
import SessionModel from '../../database/models/session.model.js';

describe('Months — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
    await LevelModel.deleteMany({});
    await MonthModel.deleteMany({});
    await SessionModel.deleteMany({});
  });

  const validLevelPayload = {
    levelNumber: 1,
    title: 'Beginner Level',
    description: 'First level',
    order: 1,
    durationMonths: 2
  };

  const setupData = async () => {
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const student = await createStudent();
    const studentToken = getToken(student);
    const course = await createCourse(admin._id);

    // Create level -> auto-generates months
    const levelRes = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validLevelPayload, courseId: course._id });
    
    const levelId = levelRes.body.data.level._id;
    
    // Fetch generated months
    const months = await MonthModel.find({ levelId });

    // Create active enrollment for student
    await createEnrollment(student._id, course._id, 'active');

    return { adminToken, studentToken, courseId: course._id, levelId, months };
  };

  it('GET /api/v1/month/level/:levelId — enrolled student → 200', async () => {
    const { studentToken, levelId } = await setupData();
    const res = await request(app)
      .get(`/api/v1/month/level/${levelId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.months).toBeInstanceOf(Array);
  });

  it('GET /api/v1/month/level/:levelId — non-enrolled student → 403', async () => {
    const { levelId } = await setupData();
    const student2 = await createStudent({ email: 'student2@test.com' });
    const student2Token = getToken(student2);
    const res = await request(app)
      .get(`/api/v1/month/level/${levelId}`)
      .set('Authorization', `Bearer ${student2Token}`);
    expect(res.status).toBe(403);
  });

  it('GET /api/v1/month/course/:courseId — enrolled student → 200', async () => {
    const { studentToken, courseId } = await setupData();
    const res = await request(app)
      .get(`/api/v1/month/course/${courseId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.months).toBeInstanceOf(Array);
  });

  it('GET /api/v1/month/:id — enrolled student → 200', async () => {
    const { studentToken, months } = await setupData();
    const res = await request(app)
      .get(`/api/v1/month/${months[0]._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
  });

  it('PUT /api/v1/month/:id — admin updates title → 200', async () => {
    const { adminToken, months } = await setupData();
    const res = await request(app)
      .put(`/api/v1/month/${months[0]._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Updated Month Title', objectives: ['month objective'] });
    expect(res.status).toBe(200);
    expect(res.body.data.month.title).toBe('Updated Month Title');
  });

  it('PUT /api/v1/month/:id — student blocked → 403', async () => {
    const { studentToken, months } = await setupData();
    const res = await request(app)
      .put(`/api/v1/month/${months[0]._id}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Try Update' });
    expect(res.status).toBe(403);
  });

  it('DELETE /api/v1/month/:id — admin → 200', async () => {
    const { adminToken, months } = await setupData();
    const res = await request(app)
      .delete(`/api/v1/month/${months[0]._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('POST /api/v1/month — always → 403 (create is disabled)', async () => {
    const { adminToken, levelId, courseId } = await setupData();
    const res = await request(app)
      .post('/api/v1/month')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ 
        title: 'New Month', 
        levelId, 
        courseId,
        monthNumber: 3,
        startDate: '2028-01-01T00:00:00Z',
        endDate: '2028-02-01T00:00:00Z'
      });
    expect(res.status).toBe(403); // Or 404 if route doesn't exist. We check for creation rejection.
  });
});
