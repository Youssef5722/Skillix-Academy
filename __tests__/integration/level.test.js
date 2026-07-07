// __tests__/integration/level.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse } from '../setup/helpers.js';
import LevelModel from '../../database/models/level.model.js';
import CourseModel from '../../database/models/course.model.js';
import MonthModel from '../../database/models/month.model.js';
import SessionModel from '../../database/models/session.model.js';
import ContentModel from '../../database/models/content.model.js';
import EnrollmentModel from '../../database/models/enrollment.model.js';

describe('Levels — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
    await LevelModel.deleteMany({});
    await MonthModel.deleteMany({});
    await SessionModel.deleteMany({});
    await ContentModel.deleteMany({});
  });

  const validLevelPayload = {
    levelNumber: 1,
    title: 'Beginner Level',
    description: 'First level',
    order: 1,
    durationMonths: 2,
    objectives: ['Learn basics', 'Understand concepts']
  };

  it('POST /api/v1/level — admin creates level → 201 + months + sessions auto-generated', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    const res = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, courseId: course._id });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const createdLevel = await LevelModel.findById(res.body.data.level._id);
    expect(createdLevel).not.toBeNull();

    // Verify auto-generation
    const months = await MonthModel.find({ levelId: createdLevel._id });
    expect(months.length).toBe(2);

    const sessions = await SessionModel.find({ levelId: createdLevel._id });
    expect(sessions.length).toBe(16); // 2 months * 8 sessions
  });

  it('Create level — check course.meta.levelsCount incremented by 1', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);
    expect(course.meta.levelsCount).toBe(0);

    await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, courseId: course._id });

    const updatedCourse = await CourseModel.findById(course._id);
    expect(updatedCourse.meta.levelsCount).toBe(1);
  });

  it('Create level — check level.meta.monthsCount matches generated months count', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    const res = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, courseId: course._id });

    const createdLevel = await LevelModel.findById(res.body.data.level._id);
    expect(createdLevel.meta.monthsCount).toBe(2);
  });

  it('DELETE /api/v1/level/:id — cascade delete + course.meta.levelsCount decremented', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    // Create a level first
    const createRes = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, courseId: course._id });
    
    const levelId = createRes.body.data.level._id;

    // Add dummy content
    const session = await SessionModel.findOne({ levelId });
    await ContentModel.create({
      sessionId: session._id,
      levelId,
      title: 'Dummy content',
      contentType: 'text',
      payload: { textContent: 'Some text content here' },
      order: 1
    });

    // Delete the level
    const deleteRes = await request(app)
      .delete(`/api/v1/level/${levelId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.status).toBe(200);

    // Verify cascade deletion
    const levelInDb = await LevelModel.findById(levelId);
    expect(levelInDb).toBeNull();
    const monthsInDb = await MonthModel.find({ levelId });
    expect(monthsInDb.length).toBe(0);
    const sessionsInDb = await SessionModel.find({ levelId });
    expect(sessionsInDb.length).toBe(0);
    const contentInDb = await ContentModel.find({ levelId });
    expect(contentInDb.length).toBe(0);

    // Verify course counter decremented
    const updatedCourse = await CourseModel.findById(course._id);
    expect(updatedCourse.meta.levelsCount).toBe(0);
  });

  it('GET /api/v1/level/:id — enrolled student → 200', async () => {
    const student = await createStudent();
    const studentToken = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);
    
    // Admin creates level
    const adminToken = getToken(admin);
    const createRes = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validLevelPayload, courseId: course._id });
    const levelId = createRes.body.data.level._id;

    // Enroll student
    await EnrollmentModel.create({
      studentId: student._id,
      courseId: course._id,
      status: 'active',
      payment: { amount: 100, status: 'completed' }
    });

    // Student accesses level
    const res = await request(app)
      .get(`/api/v1/level/${levelId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/v1/level/:id — non-enrolled student → 403', async () => {
    const student = await createStudent();
    const studentToken = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);
    
    const adminToken = getToken(admin);
    const createRes = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validLevelPayload, courseId: course._id });
    const levelId = createRes.body.data.level._id;

    // NO enrollment record created

    const res = await request(app)
      .get(`/api/v1/level/${levelId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
  });

  it('PUT /api/v1/level/:id — admin updates title → 200', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);
    const createRes = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, courseId: course._id });
    const levelId = createRes.body.data.level._id;

    const res = await request(app)
      .put(`/api/v1/level/${levelId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Level Title', objectives: ['Updated objective'] });
    
    expect(res.status).toBe(200);
    expect(res.body.data.level.title).toBe('Updated Level Title');
  });

  it('GET /api/v1/level/slug/:slug — enrolled student → 200', async () => {
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const course = await createCourse(admin._id);
    await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validLevelPayload, courseId: course._id });

    const student = await createStudent();
    const studentToken = getToken(student);
    const EnrollmentModel = (await import('../../database/models/enrollment.model.js')).default;
    await EnrollmentModel.create({
      studentId: student._id,
      courseId: course._id,
      status: 'active'
    });

    const res = await request(app)
      .get(`/api/v1/level/slug/${course.slug}`)
      .set('Authorization', `Bearer ${studentToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.levels).toBeInstanceOf(Array);
  });
});
