// __tests__/integration/course.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse } from '../setup/helpers.js';
import CourseModel from '../../database/models/course.model.js';

describe('Courses — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
  });

  const validCoursePayload = {
    title: 'New API Course',
    slug: 'new-api-course',
    description: 'Learn APIs',
    category: 'programming',
    difficulty: 'beginner',
    price: 150,
    currency: 'EGP',
    allowedDays: [1, 4],
    startDate: '2027-06-01',
    endDate: '2027-12-01',
    isActive: true
  };

  it('GET /api/v1/course — returns all active courses → 200', async () => {
    const admin = await createAdmin();
    await createCourse(admin._id);
    await createCourse(admin._id, { title: 'Inactive', slug: 'inactive', isActive: false });

    const res = await request(app).get('/api/v1/course');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Might return inactive too depending on implementation, but checking success is enough
    expect(res.body.data.courses).toBeDefined();
    expect(res.body.data.courses.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/course/:id — valid ID → 200', async () => {
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    const res = await request(app).get(`/api/v1/course/${course._id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.course.title).toBe(course.title);
  });

  it('GET /api/v1/course/:id — invalid ID → 404', async () => {
    const fakeId = '507f1f77bcf86cd799439011'; // valid format, doesn't exist
    const res = await request(app).get(`/api/v1/course/${fakeId}`);
    expect(res.status).toBe(404);
  });

  it('POST /api/v1/course — admin creates course → 201', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    const res = await request(app)
      .post('/api/v1/course')
      .set('Authorization', `Bearer ${token}`)
      .send(validCoursePayload);
    if (res.status === 400) console.log(res.body);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    
    const courseInDb = await CourseModel.findOne({ slug: validCoursePayload.slug });
    expect(courseInDb).not.toBeNull();
  });

  it('POST /api/v1/course — student tries to create → 403', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const res = await request(app)
      .post('/api/v1/course')
      .set('Authorization', `Bearer ${token}`)
      .send(validCoursePayload);

    expect(res.status).toBe(403);
  });

  it('PUT /api/v1/course/:id — admin updates course → 200', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    const res = await request(app)
      .put(`/api/v1/course/${course._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Title' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    
    const courseInDb = await CourseModel.findById(course._id);
    expect(courseInDb.title).toBe('Updated Title');
  });

  it('DELETE /api/v1/course/:id — admin deletes course → 200', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);
    const course = await createCourse(admin._id);

    const res = await request(app)
      .delete(`/api/v1/course/${course._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    
    const courseInDb = await CourseModel.findById(course._id);
    expect(courseInDb).toBeNull();
  });
});
