// __tests__/integration/reviews.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken, createCourse } from '../setup/helpers.js';
import ReviewModel from '../../database/models/review.model.js';
import CourseModel from '../../database/models/course.model.js';
import EnrollmentModel from '../../database/models/enrollment.model.js';

describe('Reviews — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
    await ReviewModel.deleteMany({});
  });

  it('POST /api/v1/reviews — student submits review → 201 + isApproved:false', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    await EnrollmentModel.create({ studentId: student._id, courseId: course._id, status: 'active' });

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id, rating: 4, review: 'Great course' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const reviewInDb = await ReviewModel.findOne({ studentId: student._id });
    expect(reviewInDb).not.toBeNull();
    expect(reviewInDb.isApproved).toBe(false);
    expect(reviewInDb.review).toBe('Great course'); // Verify 'review' field (not comment)
  });

  it('POST /api/v1/reviews — duplicate review same course → 409', async () => {
    const student = await createStudent();
    const token = getToken(student);
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    await EnrollmentModel.create({ studentId: student._id, courseId: course._id, status: 'active' });

    await ReviewModel.create({ courseId: course._id, studentId: student._id, rating: 5, review: 'First' });

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: course._id, rating: 4, review: 'Second' });
    if (res.status === 500) console.log(res.body);
    expect(res.status).toBe(409); 
  });

  it('GET /api/v1/reviews/course/:id — only approved shown → 200', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    await ReviewModel.create({ courseId: course._id, studentId: student1._id, rating: 5, review: 'App', isApproved: true });
    await ReviewModel.create({ courseId: course._id, studentId: student2._id, rating: 4, review: 'Pend', isApproved: false });

    const res = await request(app).get(`/api/v1/reviews/course/${course._id}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].review).toBe('App');
  });

  it('PUT /api/v1/reviews/:id/approve — admin approves → 200 + course.rating.average updated', async () => {
    const student = await createStudent();
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const course = await createCourse(admin._id);

    const review = await ReviewModel.create({ courseId: course._id, studentId: student._id, rating: 4, review: 'Test' });

    const res = await request(app)
      .put(`/api/v1/reviews/${review._id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);

    const updatedReview = await ReviewModel.findById(review._id);
    expect(updatedReview.isApproved).toBe(true);

    const updatedCourse = await CourseModel.findById(course._id);
    expect(updatedCourse.rating.average).toBe(4);
    expect(updatedCourse.rating.count).toBe(1);
  });

  it('DELETE /api/v1/reviews/:id — rating recalculates → 200', async () => {
    const student1 = await createStudent({ email: 's1@test.com' });
    const student2 = await createStudent({ email: 's2@test.com' });
    const admin = await createAdmin();
    const adminToken = getToken(admin);
    const course = await createCourse(admin._id);

    // Initial state: two approved reviews
    const rev1 = await ReviewModel.create({ courseId: course._id, studentId: student1._id, rating: 5, review: 'R1', isApproved: true });
    await ReviewModel.create({ courseId: course._id, studentId: student2._id, rating: 3, review: 'R2', isApproved: true });

    // Manually set course rating for before state
    await CourseModel.findByIdAndUpdate(course._id, { 'rating.average': 4, 'rating.count': 2 });

    const res = await request(app)
      .delete(`/api/v1/reviews/${rev1._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);

    const updatedCourse = await CourseModel.findById(course._id);
    expect(updatedCourse.rating.count).toBe(1);
    expect(updatedCourse.rating.average).toBe(3); // (0+3)/1
  });

  it('Review model uses "review" field not "comment"', async () => {
    const student = await createStudent();
    const admin = await createAdmin();
    const course = await createCourse(admin._id);

    const rev = await ReviewModel.create({ courseId: course._id, studentId: student._id, rating: 5, review: 'MyReview' });
    expect(rev.review).toBe('MyReview');
    expect(rev.comment).toBeUndefined();
  });
});
