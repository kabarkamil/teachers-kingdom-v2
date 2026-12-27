import { describe, expect, it } from 'vitest';
import {
  CEFR_LEVELS,
  getAll18LearningPaths,
  isForbiddenPreA1,
  cefrLevelSchema,
  calculatePackageSummary,
  evaluateCancellationRule,
  calculateLoyaltyEntitlement,
  calculateSm2Review,
} from '../src/index.js';

describe('CEFR rules and 18 learning paths', () => {
  it('defines strictly A1 through C2 with zero Pre-A1', () => {
    expect(CEFR_LEVELS).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    expect(isForbiddenPreA1('Pre-A1')).toBe(true);
    expect(isForbiddenPreA1('PRE_A1')).toBe(true);
    expect(isForbiddenPreA1('A0')).toBe(true);
    expect(isForbiddenPreA1('A1')).toBe(false);
    expect(cefrLevelSchema.safeParse('Pre-A1').success).toBe(false);
    expect(cefrLevelSchema.safeParse('A1').success).toBe(true);
    expect(cefrLevelSchema.safeParse('C2').success).toBe(true);
  });

  it('produces exactly 18 unique learning paths (3 languages x 6 levels)', () => {
    const paths = getAll18LearningPaths();
    expect(paths).toHaveLength(18);
    expect(new Set(paths.map((p) => p.pathId)).size).toBe(18);
  });
});

describe('Tutoring pricing, First Free Class untimed rule, 24h cancellation & Free Class Family', () => {
  it('computes 500 TL / 60 min one-to-one with loyalty 10+1 and untimed First Free Class', () => {
    const res = calculatePackageSummary({
      mode: 'ONE_TO_ONE',
      paidLessons: 10,
      weeklyLessons: 2,
      referralCount: 1,
      includeSupportFree: false,
    });
    expect(res.unitPricePerStudentTry).toBe(500);
    expect(res.totalPaidPerStudentTry).toBe(5000);
    expect(res.firstFreeClassUntimed).toBe(true);
    expect(res.loyaltyFreeLessons).toBe(1);
    expect(res.referralFreeLessons).toBe(1);
    expect(res.timedFreeLessons).toBe(2); // 1 loyalty + 1 referral (First Free is untimed)
    expect(res.totalFreeClassesCount).toBe(3); // +1 First Free Class
    expect(res.totalTimedLessons).toBe(12);
    expect(res.totalTimedActiveMinutes).toBe(720);
    expect(res.classic45MinutesEquivalent).toBe(450);
    expect(res.extraMinutesVs45MinSystem).toBe(270);
  });

  it('computes 250 TL / person / 60 min for 2-4 person small group', () => {
    const res = calculatePackageSummary({
      mode: 'SMALL_GROUP',
      paidLessons: 8,
      weeklyLessons: 2,
      referralCount: 0,
      includeSupportFree: true,
      groupSize: 4,
    });
    expect(res.unitPricePerStudentTry).toBe(250);
    expect(res.totalPaidPerStudentTry).toBe(2000);
    expect(res.groupSize).toBe(4);
    expect(res.totalGroupRevenueTry).toBe(8000);
    expect(res.supportFreeLessons).toBe(1);
    expect(res.loyaltyFreeLessons).toBe(0);
  });

  it('enforces 24-hour cancellation rule for paid lessons while keeping First Free Class penalty-free', () => {
    const start = new Date('2026-12-30T15:00:00Z');
    const freeCancel = evaluateCancellationRule({
      scheduledStartAt: start,
      cancelledAt: new Date('2026-12-29T14:59:00Z'),
      lessonType: 'PAID_60',
    });
    expect(freeCancel.status).toBe('CANCELLED_FREE_24H');
    expect(freeCancel.creditCharged).toBe(0);

    const lateCancel = evaluateCancellationRule({
      scheduledStartAt: start,
      cancelledAt: new Date('2026-12-29T16:00:00Z'),
      lessonType: 'PAID_60',
    });
    expect(lateCancel.status).toBe('CANCELLED_LATE_CHARGED');
    expect(lateCancel.creditCharged).toBe(1);

    const ffcCancel = evaluateCancellationRule({
      scheduledStartAt: start,
      cancelledAt: new Date('2026-12-30T14:30:00Z'),
      lessonType: 'FIRST_FREE',
    });
    expect(ffcCancel.status).toBe('CANCELLED_FREE_24H');
    expect(ffcCancel.creditCharged).toBe(0);
  });

  it('awards +1 loyalty per 10 completed paid lessons', () => {
    expect(calculateLoyaltyEntitlement(9, 0)).toEqual({ totalEarned: 0, newlyEarned: 0 });
    expect(calculateLoyaltyEntitlement(10, 0)).toEqual({ totalEarned: 1, newlyEarned: 1 });
    expect(calculateLoyaltyEntitlement(23, 1)).toEqual({ totalEarned: 2, newlyEarned: 1 });
  });
});

describe('SM-2 spaced repetition algorithm', () => {
  it('increases interval on good recall and resets on poor recall', () => {
    const now = new Date('2026-12-27T12:00:00Z');
    const r1 = calculateSm2Review({ easeFactor: 2.5, intervalDays: 0, repetitions: 0 }, 5, now);
    expect(r1.intervalDays).toBe(1);
    expect(r1.repetitions).toBe(1);

    const r2 = calculateSm2Review(r1, 5, now);
    expect(r2.intervalDays).toBe(6);
    expect(r2.repetitions).toBe(2);

    const fail = calculateSm2Review(r2, 1, now);
    expect(fail.intervalDays).toBe(1);
    expect(fail.repetitions).toBe(0);
  });
});
