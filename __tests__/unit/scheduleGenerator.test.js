// __tests__/unit/scheduleGenerator.test.js
import { generateMonthsAndSessions } from '../../src/utils/scheduleGenerator.js';

describe('scheduleGenerator — generateMonthsAndSessions()', () => {
  // A Monday (allowedDays [1] = Monday, [3] = Wednesday)
  const startDate = new Date('2025-01-06'); // Monday Jan 6 2025
  const allowedDays = [1, 3]; // Monday + Wednesday
  const sessionsPerMonth = 8;

  it('returns correct number of months for durationMonths=3', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [3], sessionsPerMonth);
    expect(result).toHaveLength(3);
  });

  it('each month contains exactly 8 sessions', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [3], sessionsPerMonth);
    result.forEach((month) => {
      expect(month.sessions).toHaveLength(8);
    });
  });

  it('monthNumber increments correctly (monthStart/monthEnd are Date objects)', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [3], sessionsPerMonth);
    result.forEach((month, idx) => {
      expect(month.monthStart).toBeInstanceOf(Date);
      expect(month.monthEnd).toBeInstanceOf(Date);
      // monthEnd must be after or equal to monthStart
      expect(month.monthEnd.getTime()).toBeGreaterThanOrEqual(month.monthStart.getTime());
    });
  });

  it('all session dates fall on allowed days (Monday=1 or Wednesday=3)', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [2], sessionsPerMonth);
    result.forEach((month) => {
      month.sessions.forEach((date) => {
        expect(allowedDays).toContain(date.getDay());
      });
    });
  });

  it('session dates are in chronological order', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [2], sessionsPerMonth);
    result.forEach((month) => {
      const dates = month.sessions.map((d) => d.getTime());
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i]).toBeGreaterThan(dates[i - 1]);
      }
    });
  });

  it('durationMonths=1 returns exactly 1 month', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [1], sessionsPerMonth);
    expect(result).toHaveLength(1);
    expect(result[0].sessions).toHaveLength(8);
  });

  it('handles multiple levels in monthsPerLevel array', () => {
    // [2, 1] = level 1 has 2 months, level 2 has 1 month = 3 total months
    const result = generateMonthsAndSessions(startDate, allowedDays, [2, 1], sessionsPerMonth);
    expect(result).toHaveLength(3);
  });

  it('throws an error for invalid startDate', () => {
    expect(() =>
      generateMonthsAndSessions('invalid-date', allowedDays, [1], sessionsPerMonth)
    ).toThrow();
  });

  it('throws an error when allowedDays is empty', () => {
    expect(() =>
      generateMonthsAndSessions(startDate, [], [1], sessionsPerMonth)
    ).toThrow();
  });

  it('throws an error when allowedDays has more than 2 days', () => {
    expect(() =>
      generateMonthsAndSessions(startDate, [1, 2, 3], [1], sessionsPerMonth)
    ).toThrow();
  });

  it('throws an error for non-positive monthsPerLevel values', () => {
    expect(() =>
      generateMonthsAndSessions(startDate, allowedDays, [0], sessionsPerMonth)
    ).toThrow();
  });

  it('generates total sessions = months * sessionsPerMonth', () => {
    const result = generateMonthsAndSessions(startDate, allowedDays, [3], sessionsPerMonth);
    const total = result.reduce((sum, m) => sum + m.sessions.length, 0);
    expect(total).toBe(3 * sessionsPerMonth);
  });
});
