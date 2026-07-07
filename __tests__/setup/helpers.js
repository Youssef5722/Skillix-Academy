// __tests__/setup/helpers.js
// Shared test helpers — create users, tokens, courses, enrollments
import bcrypt from 'bcryptjs';
import UserModel from '../../database/models/user.model.js';
import CourseModel from '../../database/models/course.model.js';
import LevelModel from '../../database/models/level.model.js';
import EnrollmentModel from '../../database/models/enrollment.model.js';
import NotificationModel from '../../database/models/notification.model.js';
import { signAccess } from '../../src/utils/tokenGeneration.js';

/**
 * Create an admin user in the test DB.
 * Uses ADMIN_EMAIL from .env.test so the register endpoint accepts it.
 */
export const createAdmin = async (overrides = {}) => {
  return UserModel.create({
    name: 'Test Admin',
    email: process.env.ADMIN_EMAIL || 'admin@test.com',
    password: await bcrypt.hash('Admin1234!', 12),
    role: 'admin',
    emailVerified: true,
    phone: '01012345678',
    dateOfBirth: new Date('1990-01-01'),
    ...overrides,
  });
};

/**
 * Create a student user in the test DB.
 */
export const createStudent = async (overrides = {}) => {
  return UserModel.create({
    name: 'Test Student',
    email: 'student@test.com',
    password: await bcrypt.hash('Student1234!', 12),
    role: 'student',
    emailVerified: true,
    phone: '01012345679',
    dateOfBirth: new Date('1995-05-15'),
    ...overrides,
  });
};

/**
 * Generate a signed access token for a user document.
 * signAccess(id, role) — matches tokenGeneration.js signature.
 */
export const getToken = (user) => signAccess(user._id, user.role);

/**
 * Create a course in the test DB.
 */
export const createCourse = async (adminId, overrides = {}) => {
  return CourseModel.create({
    title: 'Test Course',
    slug: 'test-course',
    description: 'A test course description',
    category: 'programming',
    difficulty: 'beginner',
    price: 100,
    currency: 'EGP',
    allowedDays: [1, 3], // Monday, Wednesday
    startDate: new Date('2025-01-01'),
    createdBy: adminId,
    isActive: true,
    ...overrides,
  });
};

/**
 * Create an enrollment record in the test DB.
 */
export const createEnrollment = async (studentId, courseId, status = 'active', overrides = {}) => {
  return EnrollmentModel.create({
    studentId,
    courseId,
    status,
    snapshot: { courseTitle: 'Test Course', courseSlug: 'test-course', instructorName: 'Admin' },
    payment: { amount: 100, status: status === 'active' ? 'completed' : 'pending' },
    ...overrides,
  });
};

/**
 * Clear all collections used across tests.
 */
export const clearAllCollections = async () => {
  await UserModel.deleteMany({});
  await CourseModel.deleteMany({});
  await EnrollmentModel.deleteMany({});
  await NotificationModel.deleteMany({});
};
