// middlewares/checkEnrollment.js
import EnrollmentModel from "../../database/models/enrollment.model.js";
import LevelModel from "../../database/models/level.model.js";
import MonthModel from "../../database/models/month.model.js";
import SessionModel from "../../database/models/session.model.js";
import CourseModel from "../../database/models/course.model.js";
import { AppError } from "../utils/appError.js";
import { catchAsyncError } from "../utils/catchAsyncError.js";

/**
 * Resolve a courseId from whatever params the current route provides.
 *
 * Route patterns and their params:
 *
 *  /level/:id               → look up Level by id   → courseId
 *  /level/slug/:slug        → look up Course by slug → _id
 *  /month/:id               → look up Month  by id   → courseId
 *  /month/level/:levelId    → look up Level  by levelId → courseId
 *  /month/course/:courseId  → courseId directly
 *  /session/:id             → look up Session by id  → courseId
 *  /session/month/:monthId  → look up Month   by monthId → courseId
 *  /session/level/:levelId  → look up Level   by levelId → courseId
 *  /session/course/:courseId→ courseId directly
 */
async function resolveCourseId(req) {
  const p = req.params;

  // ── Direct courseId ──────────────────────────────────────────────────────
  if (p.courseId) return p.courseId;

  // ── Level by numeric/ObjectId id ─────────────────────────────────────────
  if (p.id) {
    // Try Level first (level routes use /:id)
    const level = await LevelModel.findById(p.id).select("courseId").lean();
    if (level) return level.courseId;

    // Try Month (month routes use /:id)
    const month = await MonthModel.findById(p.id).select("courseId").lean();
    if (month) return month.courseId;

    // Try Session (session routes use /:id)
    const session = await SessionModel.findById(p.id).select("courseId").lean();
    if (session) return session.courseId;

    return null;
  }

  // ── Level by course slug (/level/slug/:slug) ──────────────────────────────
  if (p.slug) {
    const course = await CourseModel.findOne({ slug: p.slug }).select("_id").lean();
    if (course) return course._id;
    return null;
  }

  // ── Month or Session by levelId ────────────────────────────────────────────
  if (p.levelId) {
    const level = await LevelModel.findById(p.levelId).select("courseId").lean();
    if (level) return level.courseId;
    return null;
  }

  // ── Session by monthId ────────────────────────────────────────────────────
  if (p.monthId) {
    const month = await MonthModel.findById(p.monthId).select("courseId").lean();
    if (month) return month.courseId;
    return null;
  }

  // ── Session by sessionId ────────────────────────────────────────────────────
  if (p.sessionId) {
    const session = await SessionModel.findById(p.sessionId).select("courseId").lean();
    if (session) return session.courseId;
    return null;
  }

  return null;
}

const checkEnrollment = catchAsyncError(async (req, res, next) => {
  const courseId = await resolveCourseId(req);

  if (!courseId) {
    return next(
      new AppError(
        "Could not determine the course for this resource. " +
          "Ensure you are providing a valid resource identifier.",
        400
      )
    );
  }

  // Make courseId available downstream if controllers need it
  req.courseId = courseId;

  // Bypass enrollment check for admins
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  const studentId = req.user._id; // set by protect middleware

  // Verify the student has an active enrollment in that course
  const enrollment = await EnrollmentModel.findOne({
    studentId,
    courseId,
    status: "active",
  });

  if (!enrollment) {
    return next(
      new AppError(
        "You are not enrolled in this course or your request is not approved yet.",
        403
      )
    );
  }

  next();
});

export default checkEnrollment;
