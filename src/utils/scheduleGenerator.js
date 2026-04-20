// utils/scheduleGenerator.js

/**
 * Generate all session dates for a course
 * @param {Date} startDate - تاريخ بداية الكورس
 * @param {number[]} allowedDays - الأيام المسموحة (مثلاً [1,3,5])
 * @param {number[]} monthsPerLevel - مصفوفة بعدد الشهور في كل ليفل (مثلاً [2,1,2])
 * @param {number} sessionsPerMonth - عدد الحصص في كل شهر (مثلاً 8)
 * @returns {Object[]} مصفوفة من الكائنات لكل شهر: { monthStart, monthEnd, sessions: [تواريخ الحصص] }
 */
/**
 * @param {Date} startDate
 * @param {number[]} allowedDays
 * @param {number[]} monthsPerLevel
 * @param {number} sessionsPerMonth
 * @param {Date} [endDate] - تاريخ نهاية الكورس (اختياري)
 * @returns {Object[]} مصفوفة من الكائنات لكل شهر: { monthStart, monthEnd, sessions: [تواريخ الحصص] }
 */
function generateMonthsAndSessions(startDate, allowedDays, monthsPerLevel, sessionsPerMonth = 8, endDate = null) {
  if (!startDate || isNaN(new Date(startDate))) throw new Error('startDate غير صالح');
  if (!Array.isArray(allowedDays) || allowedDays.length === 0) throw new Error('allowedDays يجب أن يحتوي على أيام');
  if (allowedDays.length !== 2) throw new Error('يجب تحديد يومين فقط في الأسبوع في allowedDays لضمان توزيع 8 حصص في الشهر بشكل صحيح');
  if (!Array.isArray(monthsPerLevel) || monthsPerLevel.some(m => m <= 0)) throw new Error('monthsPerLevel يجب أن يحتوي على أرقام موجبة');
  if (sessionsPerMonth <= 0) throw new Error('sessionsPerMonth يجب أن يكون رقم موجب');
  let currentDate = new Date(startDate);
  let monthsResult = [];
  for (let levelIdx = 0; levelIdx < monthsPerLevel.length; levelIdx++) {
    const months = monthsPerLevel[levelIdx];
    for (let month = 0; month < months; month++) {
      let monthSessions = 0;
      let sessionDates = [];
      let monthStart = null;
      let monthEnd = null;
      while (monthSessions < sessionsPerMonth) {
        if (endDate && currentDate > endDate) break;
        if (allowedDays.includes(currentDate.getDay())) {
          const sessionDate = new Date(currentDate);
          sessionDates.push(sessionDate);
          if (!monthStart) monthStart = sessionDate;
          monthEnd = sessionDate;
          monthSessions++;
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }
      monthsResult.push({
        monthStart,
        monthEnd,
        sessions: sessionDates
      });
    }
  }
  return monthsResult;
}

export { generateMonthsAndSessions };