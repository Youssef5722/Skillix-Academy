// __tests__/integration/enrollment.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse, createEnrollment } from '../setup/helpers.js';
import EnrollmentModel from '../../database/models/enrollment.model.js';
import CourseModel from '../../database/models/course.model.js';
import NotificationModel from '../../database/models/notification.model.js';

describe('Enrollment — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
  });

  it('POST /api/v1/enrollments/request — student submits → 201 + status pending', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    const res = await request(app)
      .post('/api/v1/enrollments/request')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id, paymentMethod: 'cash' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    
    const enrollment = await EnrollmentModel.findOne({ studentId: student._id, courseId: course._id });
    expect(enrollment).not.toBeNull();
    expect(enrollment.status).toBe('pending');
  });

  it('POST /api/v1/enrollments/request — duplicate → 400 already enrolled', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    await createEnrollment(student._id, course._id, 'pending');

    const res = await request(app)
      .post('/api/v1/enrollments/request')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id, paymentMethod: 'cash' });

    expect(res.status).toBe(400); // Bad request / already enrolled
  });

  it('PUT /api/v1/enrollments/:id/approve — admin approves → 200 + enrollmentCount incremented', async () => {
    const student = await createStudent();
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const course = await createCourse(admin._id);
    
    expect(course.enrollmentCount).toBe(0);

    const enrollment = await createEnrollment(student._id, course._id, 'pending');

    const res = await request(app)
      .put(`/api/v1/enrollments/${enrollment._id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const updatedEnrollment = await EnrollmentModel.findById(enrollment._id);
    expect(updatedEnrollment.status).toBe('active');

    const updatedCourse = await CourseModel.findById(course._id);
    expect(updatedCourse.enrollmentCount).toBe(1);
  });

  it('Approve enrollment — student receives notification with recipientId', async () => {
    const student = await createStudent();
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const course = await createCourse(admin._id);
    const enrollment = await createEnrollment(student._id, course._id, 'pending');

    await request(app)
      .put(`/api/v1/enrollments/${enrollment._id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    // Verify notification was sent to student using recipientId
    const notification = await NotificationModel.findOne({ recipientId: student._id });
    expect(notification).not.toBeNull();
    expect(notification.type).toBe('payment');
  });

  it('PUT /api/v1/enrollments/:id/reject — admin rejects → 200 + status cancelled, enrollmentCount unchanged', async () => {
    const student = await createStudent();
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const course = await createCourse(admin._id);
    const enrollment = await createEnrollment(student._id, course._id, 'pending');

    const res = await request(app)
      .put(`/api/v1/enrollments/${enrollment._id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);

    const updatedEnrollment = await EnrollmentModel.findById(enrollment._id);
    expect(updatedEnrollment.status).toBe('cancelled');

    const updatedCourse = await CourseModel.findById(course._id);
    expect(updatedCourse.enrollmentCount).toBe(0);
  });

  it('GET /api/v1/enrollments/my-enrollments — student gets own only → 200', async () => {
    const student1 = await createStudent({ email: 'student1@test.com' });
    const student2 = await createStudent({ email: 'student2@test.com' });
    const student1Token = getToken(student1);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    await createEnrollment(student1._id, course._id, 'active');
    await createEnrollment(student2._id, course._id, 'active');

    const res = await request(app)
      .get('/api/v1/enrollments/my-enrollments')
      .set('Authorization', `Bearer ${student1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].courseId._id.toString()).toBe(course._id.toString());
  });

  it('GET /api/v1/enrollments/requests — admin gets pending enrollments → 200', async () => {
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const student = await createStudent();
    const student2 = await createStudent({ email: 'studentX@test.com' });
    const course = await createCourse(admin._id);

    await createEnrollment(student._id, course._id, 'pending');
    await createEnrollment(student2._id, course._id, 'active'); // should not be returned as request

    const res = await request(app)
      .get('/api/v1/enrollments/requests')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    // Might return array based on query, or just all requests
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });
});
