// __tests__/integration/content.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse, createEnrollment } from '../setup/helpers.js';
import LevelModel from '../../database/models/level.model.js';
import MonthModel from '../../database/models/month.model.js';
import SessionModel from '../../database/models/session.model.js';
import ContentModel from '../../database/models/content.model.js';

describe('Content — Integration', () => {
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
    durationMonths: 2
  };

  const setupData = async (pastDate = false) => {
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
    
    // Fetch sessions
    const sessions = await SessionModel.find({ levelId });
    const session = sessions[0];

    // Modify session scheduledDate to past if requested
    if (pastDate) {
      session.scheduledDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago
      await session.save();
    }

    // Create active enrollment for student
    await createEnrollment(student._id, course._id, 'active');

    return { adminToken, studentToken, session, courseId: course._id, levelId };
  };

  it('POST /api/v1/content — admin creates text content → 201', async () => {
    const { adminToken, session, levelId } = await setupData();
    const res = await request(app)
      .post('/api/v1/content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sessionId: session._id,
        levelId,
        contentType: 'text',
        title: 'Welcome Text',
        order: 1,
        payload: { textContent: 'Hello world' }
      });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Welcome Text');
  });

  it('POST /api/v1/content — student blocked → 403', async () => {
    const { studentToken, session, levelId } = await setupData();
    const res = await request(app)
      .post('/api/v1/content')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        sessionId: session._id,
        levelId,
        contentType: 'text',
        title: 'Welcome Text',
        order: 1,
        payload: { textContent: 'Hello world' }
      });
    expect(res.status).toBe(403);
  });

  it('GET /api/v1/content/session/:id/admin — admin gets session content → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    await ContentModel.create({ sessionId: session._id, levelId, title: 'Test Content', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
    const res = await request(app)
      .get(`/api/v1/content/session/${session._id}/admin`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.content).toBeInstanceOf(Array);
    expect(res.body.data.content.length).toBe(1);
  });

  describe('GET /api/v1/content/session/:id/student', () => {
    it('enrolled student + past/today scheduledDate → 200', async () => {
      const { studentToken, session, levelId } = await setupData(true); // pastDate = true
      await ContentModel.create({ sessionId: session._id, levelId, title: 'Test Content', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
      const res = await request(app)
        .get(`/api/v1/content/session/${session._id}/student`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
    });

    it('enrolled student + future scheduledDate → 403', async () => {
      const { studentToken, session, levelId } = await setupData(false); 
      // Force future date
      session.scheduledDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // tomorrow
      await session.save();

      await ContentModel.create({ sessionId: session._id, levelId, title: 'Test Content', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
      const res = await request(app)
        .get(`/api/v1/content/session/${session._id}/student`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/This session will open on/);
    });

    it('non-enrolled student → 403', async () => {
      const { session, levelId } = await setupData(true);
      const student2 = await createStudent({ email: `student2_${Date.now()}@test.com` });
      const student2Token = getToken(student2);
      await ContentModel.create({ sessionId: session._id, levelId, title: 'Test Content', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
      
      const res = await request(app)
        .get(`/api/v1/content/session/${session._id}/student`)
        .set('Authorization', `Bearer ${student2Token}`);
      expect(res.status).toBe(403);
    });
  });

  it('GET /api/v1/content/search?q=test — admin searches → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    await ContentModel.create({ sessionId: session._id, levelId, title: 'Searchable Content', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
    const res = await request(app)
      .get(`/api/v1/content/search?q=Searchable`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.content).toBeInstanceOf(Array);
    expect(res.body.data.content.length).toBe(1);
  });

  it('PATCH /api/v1/content/:id — admin updates content → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    const content = await ContentModel.create({ sessionId: session._id, levelId, title: 'Old Title', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
    const res = await request(app)
      .patch(`/api/v1/content/${content._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'New Title' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('New Title');
  });

  it('DELETE /api/v1/content/:id — admin deletes → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    const content = await ContentModel.create({ sessionId: session._id, levelId, title: 'Delete me', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
    const res = await request(app)
      .delete(`/api/v1/content/${content._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('GET /api/v1/content/:id — admin gets by ID → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    const content = await ContentModel.create({ sessionId: session._id, levelId, title: 'Fetch me', contentType: 'text', payload: { textContent: 'Test' }, order: 1 });
    const res = await request(app)
      .get(`/api/v1/content/${content._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Fetch me');
  });

  it('GET /api/v1/content — admin gets all with pagination and sorting → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    await ContentModel.create({ sessionId: session._id, levelId, title: 'Paginated 1', contentType: 'text', payload: { textContent: 'T1' }, order: 1 });
    await ContentModel.create({ sessionId: session._id, levelId, title: 'Paginated 2', contentType: 'video', payload: { videoUrl: 'http://test.com/v', duration: 10 }, order: 2 });
    
    const res = await request(app)
      .get(`/api/v1/content?contentType=text&sortBy=title&sortOrder=desc&page=1&limit=5`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.content).toBeInstanceOf(Array);
  });

  it('GET /api/v1/content/session/:sessionId/available — gets available session content → 200', async () => {
    const { adminToken, session, levelId } = await setupData();
    const SessionModel = (await import('../../database/models/session.model.js')).default;
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await SessionModel.findByIdAndUpdate(session._id, { scheduledDate: yesterday });
    await ContentModel.create({ sessionId: session._id, levelId, title: 'Available Content', contentType: 'text', payload: { textContent: 'T1' }, order: 1 });
    
    const res = await request(app)
      .get(`/api/v1/content/session/${session._id}/available`)
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.contents).toBeInstanceOf(Array);
  });

  describe('Order validation', () => {
    it('allows creating content with same order in different sessions', async () => {
      const { adminToken, session, levelId } = await setupData();
      
      // Use another auto-generated session
      const sessions = await SessionModel.find({ levelId });
      const session2 = sessions[1];

      // Create content in session 1 with order 1
      const res1 = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sessionId: session._id,
          levelId,
          contentType: 'text',
          title: 'Text 1',
          order: 1,
          payload: { textContent: 'Hello 1' }
        });
      expect(res1.status).toBe(201);

      // Create content in session 2 with order 1
      const res2 = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sessionId: session2._id,
          levelId,
          contentType: 'text',
          title: 'Text 2',
          order: 1,
          payload: { textContent: 'Hello 2' }
        });
      expect(res2.status).toBe(201);
    });

    it('rejects creating content with same order in same session with 409', async () => {
      const { adminToken, session, levelId } = await setupData();

      // Create content in session 1 with order 1
      await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sessionId: session._id,
          levelId,
          contentType: 'text',
          title: 'Text 1',
          order: 1,
          payload: { textContent: 'Hello 1' }
        });

      // Try to create another content in session 1 with order 1
      const res2 = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sessionId: session._id,
          levelId,
          contentType: 'text',
          title: 'Text 2',
          order: 1,
          payload: { textContent: 'Hello 2' }
        });
      expect(res2.status).toBe(409);
    });

    it('rejects updating content to an order that already exists in the same session', async () => {
      const { adminToken, session, levelId } = await setupData();

      // Create content 1 with order 1
      const res1 = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sessionId: session._id,
          levelId,
          contentType: 'text',
          title: 'Text 1',
          order: 1,
          payload: { textContent: 'Hello 1' }
        });
      
      // Create content 2 with order 2
      const res2 = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sessionId: session._id,
          levelId,
          contentType: 'text',
          title: 'Text 2',
          order: 2,
          payload: { textContent: 'Hello 2' }
        });
        
      const content2Id = res2.body.data._id;

      // Update content 2 to order 1
      const resUpdate = await request(app)
        .patch(`/api/v1/content/${content2Id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ order: 1 });
        
      expect(resUpdate.status).toBe(409);
    });
  });
});
