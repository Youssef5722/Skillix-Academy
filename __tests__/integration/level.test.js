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

  // ── NEW: Level-chaining date tests ─────────────────────────────────────────

  it('Create 2nd level in same course → sessions start after 1st level\'s last session', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    // Create level 1 (durationMonths: 1)
    const res1 = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, levelNumber: 1, durationMonths: 1, courseId: course._id });
    expect(res1.status).toBe(201);

    const level1 = await LevelModel.findById(res1.body.data.level._id);
    expect(level1.endDate).not.toBeNull();

    // Create level 2 (durationMonths: 1)
    const res2 = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, levelNumber: 2, durationMonths: 1, courseId: course._id });
    expect(res2.status).toBe(201);

    const level2 = await LevelModel.findById(res2.body.data.level._id);

    // Level 2 must start after level 1 ends — no overlap
    expect(level2.startDate.getTime()).toBeGreaterThan(level1.endDate.getTime());

    // No session in level 2 should have a scheduledDate <= any session in level 1
    const sessions1 = await SessionModel.find({ levelId: level1._id });
    const sessions2 = await SessionModel.find({ levelId: level2._id });
    const lastDateL1 = Math.max(...sessions1.map(s => new Date(s.scheduledDate).getTime()));
    const firstDateL2 = Math.min(...sessions2.map(s => new Date(s.scheduledDate).getTime()));
    expect(firstDateL2).toBeGreaterThan(lastDateL1);
  });

  it('Delete middle level → subsequent level is re-scheduled without gap', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    // Create levels 1, 2, 3 (1 month each)
    for (const num of [1, 2, 3]) {
      const r = await request(app)
        .post('/api/v1/level')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validLevelPayload, levelNumber: num, durationMonths: 1, courseId: course._id });
      expect(r.status).toBe(201);
    }

    const level1 = await LevelModel.findOne({ courseId: course._id, levelNumber: 1 });
    const level2 = await LevelModel.findOne({ courseId: course._id, levelNumber: 2 });
    const level3Before = await LevelModel.findOne({ courseId: course._id, levelNumber: 3 });

    // Delete level 2
    const delRes = await request(app)
      .delete(`/api/v1/level/${level2._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    // Level 2 should be gone
    expect(await LevelModel.findById(level2._id)).toBeNull();

    // Level 3 should still exist and be re-scheduled
    const level3After = await LevelModel.findById(level3Before._id);
    expect(level3After).not.toBeNull();

    // Level 3's new startDate must be the day after Level 1's endDate
    const expectedStart = new Date(level1.endDate);
    expectedStart.setDate(expectedStart.getDate() + 1);
    // Compare date-only (ignore time-of-day)
    expect(level3After.startDate.toDateString()).toBe(expectedStart.toDateString());

    // Level 3's first session must be after level 1's last session
    const sessions1 = await SessionModel.find({ levelId: level1._id });
    const sessions3 = await SessionModel.find({ levelId: level3After._id });
    expect(sessions3.length).toBe(8); // 1 month * 8 sessions
    const lastDateL1 = Math.max(...sessions1.map(s => new Date(s.scheduledDate).getTime()));
    const firstDateL3 = Math.min(...sessions3.map(s => new Date(s.scheduledDate).getTime()));
    expect(firstDateL3).toBeGreaterThan(lastDateL1);
  });

  it('GET /api/v1/level/course/:courseId — returns levels with nested months and sessions', async () => {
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
      .get(`/api/v1/level/course/${course._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    
    console.log("=== JSON EXAMPLE FOR USER ===");
    console.log(JSON.stringify(res.body, null, 2));
    
    expect(res.status).toBe(200);
    expect(res.body.data.levels).toBeInstanceOf(Array);
    expect(res.body.data.levels.length).toBeGreaterThan(0);
    
    const level = res.body.data.levels[0];
    expect(level.months).toBeInstanceOf(Array);
    expect(level.months.length).toBeGreaterThan(0);
    
    const month = level.months[0];
    expect(month.sessions).toBeInstanceOf(Array);
    expect(month.sessions.length).toBeGreaterThan(0);
    
    const session = month.sessions[0];
    expect(session).toHaveProperty('scheduledDate');
    expect(session).toHaveProperty('_id');
    expect(session).toHaveProperty('title');
    expect(session).toHaveProperty('sessionNumber');
  });

  it('Create level — check month and session orders are correctly and sequentially generated', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    const res = await request(app)
      .post('/api/v1/level')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validLevelPayload, courseId: course._id });

    expect(res.status).toBe(201);
    const createdLevel = res.body.data.level;

    // Check months order
    const months = await MonthModel.find({ levelId: createdLevel._id }).sort({ monthNumber: 1 });
    expect(months.length).toBeGreaterThan(0);
    months.forEach((month, index) => {
      expect(month.order).toBe(index);
    });

    // Check sessions order for the first month
    const sessions = await SessionModel.find({ monthId: months[0]._id }).sort({ sessionNumber: 1 });
    expect(sessions.length).toBeGreaterThan(0);
    sessions.forEach((session, index) => {
      expect(session.order).toBe(index);
    });
  });
});
