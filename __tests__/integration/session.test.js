// __tests__/integration/session.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse, createEnrollment } from '../setup/helpers.js';
import LevelModel from '../../database/models/level.model.js';
import MonthModel from '../../database/models/month.model.js';
import SessionModel from '../../database/models/session.model.js';

describe('Sessions — Integration', () => {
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

    // Create level -> auto-generates months + sessions
    const levelRes = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validLevelPayload, courseId: course._id });
    
    const levelId = levelRes.body.data.level._id;
    const months = await MonthModel.find({ levelId });
    const monthId = months[0]._id;

    // Fetch sessions
    const sessions = await SessionModel.find({ levelId });

    // Create active enrollment for student
    await createEnrollment(student._id, course._id, 'active');

    return { adminToken, studentToken, courseId: course._id, levelId, monthId, sessions };
  };

  it('GET /api/v1/session/month/:monthId — enrolled → 200', async () => {
    const { studentToken, monthId } = await setupData();
    const res = await request(app)
      .get(`/api/v1/session/month/${monthId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.sessions).toBeInstanceOf(Array);
  });

  it('GET /api/v1/session/level/:levelId — enrolled → 200', async () => {
    const { studentToken, levelId } = await setupData();
    const res = await request(app)
      .get(`/api/v1/session/level/${levelId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.sessions).toBeInstanceOf(Array);
  });

  it('GET /api/v1/session/course/:courseId — enrolled → 200', async () => {
    const { studentToken, courseId } = await setupData();
    const res = await request(app)
      .get(`/api/v1/session/course/${courseId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.sessions).toBeInstanceOf(Array);
  });

  it('GET /api/v1/session/:id — enrolled → 200', async () => {
    const { studentToken, sessions } = await setupData();
    const res = await request(app)
      .get(`/api/v1/session/${sessions[0]._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
  });

  it('GET /api/v1/session/:id — non-enrolled → 403', async () => {
    const { sessions } = await setupData();
    const student2 = await createStudent({ email: 'student2@test.com' });
    const student2Token = getToken(student2);
    const res = await request(app)
      .get(`/api/v1/session/${sessions[0]._id}`)
      .set('Authorization', `Bearer ${student2Token}`);
    expect(res.status).toBe(403);
  });

  it('PUT /api/v1/session/:id — admin → 200', async () => {
    const { adminToken, sessions } = await setupData();
    const res = await request(app)
      .put(`/api/v1/session/${sessions[0]._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Updated Session Title', objectives: ['session obj'] });
    expect(res.status).toBe(200);
    expect(res.body.data.session.title).toBe('Updated Session Title');
  });

  it('DELETE /api/v1/session/:id — admin → 200', async () => {
    const { adminToken, sessions } = await setupData();
    const res = await request(app)
      .delete(`/api/v1/session/${sessions[0]._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('POST /api/v1/session — always → 403 (create is disabled)', async () => {
    const { adminToken, levelId, monthId, courseId } = await setupData();
    const res = await request(app)
      .post('/api/v1/session')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ 
        title: 'New Session', 
        levelId, 
        monthId, 
        courseId,
        sessionNumber: 5,
        description: 'A valid description of length > 10',
        objectives: ['valid obj'],
        order: 1,
        duration: 120
      });
    expect(res.status).toBe(403);
  });
});
