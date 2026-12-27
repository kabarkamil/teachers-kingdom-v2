export const DEFAULT_CONTACT_PHONE = '+90 505 099 07 43';
export const DEFAULT_WHATSAPP_NUMBER = '905050990743';
export const DEFAULT_ONE_TO_ONE_PRICE_TRY = 500;
export const DEFAULT_SMALL_GROUP_PRICE_TRY = 250;
export const PAID_LESSON_DURATION_MINUTES = 60;
export const SMALL_GROUP_MIN_STUDENTS = 2;
export const SMALL_GROUP_MAX_STUDENTS = 4;
export const LOYALTY_THRESHOLD_PAID_LESSONS = 10;
export const FREE_CANCELLATION_HOURS = 24;

export type TutoringMode = 'ONE_TO_ONE' | 'SMALL_GROUP';
export type TutoringFormat = 'ONLINE' | 'IN_PERSON_ANTALYA';
export type LessonBookingType =
  | 'PAID_60'
  | 'FIRST_FREE'
  | 'SUPPORT_FREE'
  | 'LOYALTY_FREE'
  | 'REFERRAL_FREE';

export interface PackageCalculatorInput {
  mode: TutoringMode;
  paidLessons: number;
  weeklyLessons: number;
  referralCount: number;
  includeSupportFree: boolean;
  oneToOnePriceTry?: number;
  smallGroupPriceTry?: number;
  groupSize?: number;
}

export interface PackageCalculatorResult {
  mode: TutoringMode;
  unitPricePerStudentTry: number;
  paidLessons: number;
  totalPaidPerStudentTry: number;
  groupSize: number;
  totalGroupRevenueTry: number;
  firstFreeClassIncluded: boolean;
  firstFreeClassUntimed: true;
  loyaltyFreeLessons: number;
  referralFreeLessons: number;
  supportFreeLessons: number;
  timedFreeLessons: number;
  totalFreeClassesCount: number;
  totalTimedLessons: number;
  paidActiveMinutes: number;
  timedFreeActiveMinutes: number;
  totalTimedActiveMinutes: number;
  classic45MinutesEquivalent: number;
  extraMinutesVs45MinSystem: number;
  effectiveCostPerTimedLessonTry: number;
  estimatedWeeks: number;
}

/**
 * Transparent Teachers Kingdom package calculator.
 * - One-to-one: 500 TL / uninterrupted 60 min (configurable)
 * - Small group (2-4 students): 250 TL per student / 60 min (configurable)
 * - First Free Class: 0 TL, NO fixed duration limit (untimed), NO obligation to continue
 * - Loyalty Free Class: +1 timed 60 min lesson per 10 completed paid lessons
 * - Referral Free Class: +1 timed 60 min lesson when referred friend completes first paid lesson
 * - Support Free Class: +1 teacher-approved reinforcement lesson
 */
export function calculatePackageSummary(
  input: PackageCalculatorInput,
): PackageCalculatorResult {
  const paidLessons = Math.max(1, Math.min(100, Math.floor(input.paidLessons)));
  const weeklyLessons = Math.max(1, Math.min(7, Math.floor(input.weeklyLessons)));
  const referralCount = Math.max(0, Math.min(20, Math.floor(input.referralCount)));
  const oneToOnePrice = input.oneToOnePriceTry ?? DEFAULT_ONE_TO_ONE_PRICE_TRY;
  const smallGroupPrice = input.smallGroupPriceTry ?? DEFAULT_SMALL_GROUP_PRICE_TRY;
  const groupSize =
    input.mode === 'SMALL_GROUP'
      ? Math.max(
          SMALL_GROUP_MIN_STUDENTS,
          Math.min(SMALL_GROUP_MAX_STUDENTS, Math.floor(input.groupSize ?? 2)),
        )
      : 1;

  const unitPricePerStudentTry =
    input.mode === 'ONE_TO_ONE' ? oneToOnePrice : smallGroupPrice;

  const totalPaidPerStudentTry = paidLessons * unitPricePerStudentTry;
  const totalGroupRevenueTry = totalPaidPerStudentTry * groupSize;

  const loyaltyFreeLessons = Math.floor(paidLessons / LOYALTY_THRESHOLD_PAID_LESSONS);
  const supportFreeLessons = input.includeSupportFree ? 1 : 0;
  const referralFreeLessons = referralCount;
  const timedFreeLessons = loyaltyFreeLessons + referralFreeLessons + supportFreeLessons;
  const totalFreeClassesCount = 1 + timedFreeLessons; // +1 for untimed First Free Class

  const totalTimedLessons = paidLessons + timedFreeLessons;
  const paidActiveMinutes = paidLessons * PAID_LESSON_DURATION_MINUTES;
  const timedFreeActiveMinutes = timedFreeLessons * PAID_LESSON_DURATION_MINUTES;
  const totalTimedActiveMinutes = totalTimedLessons * PAID_LESSON_DURATION_MINUTES;
  const classic45MinutesEquivalent = paidLessons * 45;
  const extraMinutesVs45MinSystem = totalTimedActiveMinutes - classic45MinutesEquivalent;

  const effectiveCostPerTimedLessonTry = Math.round(
    totalPaidPerStudentTry / totalTimedLessons,
  );
  const estimatedWeeks = Math.ceil(paidLessons / weeklyLessons);

  return {
    mode: input.mode,
    unitPricePerStudentTry,
    paidLessons,
    totalPaidPerStudentTry,
    groupSize,
    totalGroupRevenueTry,
    firstFreeClassIncluded: true,
    firstFreeClassUntimed: true,
    loyaltyFreeLessons,
    referralFreeLessons,
    supportFreeLessons,
    timedFreeLessons,
    totalFreeClassesCount,
    totalTimedLessons,
    paidActiveMinutes,
    timedFreeActiveMinutes,
    totalTimedActiveMinutes,
    classic45MinutesEquivalent,
    extraMinutesVs45MinSystem,
    effectiveCostPerTimedLessonTry,
    estimatedWeeks,
  };
}

export interface CancellationEvaluation {
  status: 'CANCELLED_FREE_24H' | 'CANCELLED_LATE_CHARGED';
  creditCharged: 0 | 1;
  hoursUntilLesson: number;
  freeRescheduleAllowed: boolean;
}

/**
 * 24-hour cancellation & rescheduling rule.
 * - First Free Class is always free to cancel/reschedule (no credit charged).
 * - Paid/timed lessons cancelled >= 24h before start: free reschedule, 0 credits deducted.
 * - Paid/timed lessons cancelled < 24h before start: 1 lesson credit (60 min) deducted.
 */
export function evaluateCancellationRule(params: {
  scheduledStartAt: Date;
  cancelledAt: Date;
  lessonType: LessonBookingType;
}): CancellationEvaluation {
  const diffMs = params.scheduledStartAt.getTime() - params.cancelledAt.getTime();
  const hoursUntilLesson = Number((diffMs / (1000 * 60 * 60)).toFixed(2));

  if (params.lessonType === 'FIRST_FREE') {
    return {
      status: 'CANCELLED_FREE_24H',
      creditCharged: 0,
      hoursUntilLesson,
      freeRescheduleAllowed: true,
    };
  }

  if (hoursUntilLesson >= FREE_CANCELLATION_HOURS) {
    return {
      status: 'CANCELLED_FREE_24H',
      creditCharged: 0,
      hoursUntilLesson,
      freeRescheduleAllowed: true,
    };
  }

  return {
    status: 'CANCELLED_LATE_CHARGED',
    creditCharged: 1,
    hoursUntilLesson,
    freeRescheduleAllowed: false,
  };
}

export function calculateLoyaltyEntitlement(
  completedPaidLessons: number,
  alreadyGrantedLoyaltyCount: number,
): { totalEarned: number; newlyEarned: number } {
  const safeCompleted = Math.max(0, Math.floor(completedPaidLessons));
  const safeGranted = Math.max(0, Math.floor(alreadyGrantedLoyaltyCount));
  const totalEarned = Math.floor(safeCompleted / LOYALTY_THRESHOLD_PAID_LESSONS);
  return {
    totalEarned,
    newlyEarned: Math.max(0, totalEarned - safeGranted),
  };
}
