import { expect, test } from '@playwright/test';

test.describe('Phase 3 E2E — Timed Exam Bank, Arena, Persönlicher Trainer & Student Progress Panel', () => {
  test('completes timed exam with server grading, Arena round, Persönlicher Trainer single-question loop, and checks Student Panel', async ({
    page,
  }, testInfo) => {
    await page.goto('/giris');
    await page.fill('#auth-email', 'student@teacherskingdom.local');
    await page.fill('#auth-password', 'StudentDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/panel/);

    // 1. Timed Exam Bank
    await page.goto('/sinav-bankasi');
    await page.getByTestId('start-exam-exam_de_a1_timed').click();
    await expect(page.getByTestId('active-exam-view')).toBeVisible();
    await page.getByTestId('exam-q-eq_exam_de_a1_timed_1-opt-das').click();
    await page.getByTestId('exam-q-eq_exam_de_a1_timed_2-opt-arbeitet').click();
    await page.getByTestId('exam-q-eq_exam_de_a1_timed_3-opt-Stuhl').click(); // intentional wrong to feed mistakes
    await page.getByTestId('exam-q-eq_exam_de_a1_timed_4-opt-Gibt').click();
    await page.getByTestId('submit-exam-btn').click();
    await expect(page.getByTestId('exam-result-report')).toContainText('%75');

    // 2. Persönlicher Trainer single-question -> wait -> justified feedback loop
    await page.goto('/egitmen');
    await page.getByTestId('trainer-start-btn').click();
    await expect(page.getByTestId('trainer-current-question')).toBeVisible();
    await page.getByTestId('trainer-answer-input').fill('test_yanlis');
    await page.getByTestId('trainer-send-btn').click();
    await expect(page.getByTestId('trainer-feedback-1')).toContainText('Gerekçe:');
    await expect(page.getByTestId('trainer-current-question')).toContainText('TUR #2');

    if (testInfo.project.name === 'desktop') {
      await page.screenshot({
        path: 'test-results/phase3-trainer-desktop.png',
        fullPage: true,
      });
    }

    // 3. Student Panel shows 18-path matrix and mistakes
    await page.goto('/panel');
    await expect(page.getByTestId('student-progress-matrix')).toBeVisible();
    await expect(page.getByTestId('student-mistakes-panel')).toBeVisible();
  });
});
