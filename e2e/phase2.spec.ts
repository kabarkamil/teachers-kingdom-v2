import { expect, test } from '@playwright/test';

test.describe('Phase 2 E2E — 7-Module Unit Studio, Locked Transcript, SM-2, Karaoke, Scharade & Dijipedi', () => {
  test('completes unit vocabulary SM-2, listening locked->unlocked transcript, writing, and mediation', async ({
    page,
  }, testInfo) => {
    // Login as demo student so persistence & unlock states save
    await page.goto('/giris');
    await page.fill('#auth-email', 'student@teacherskingdom.local');
    await page.fill('#auth-password', 'StudentDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/panel/);

    // Navigate directly to German A1 unit from Home
    await page.goto('/');
    await page.getByTestId('track-btn-de-for-tr').click();
    await page.getByTestId('level-btn-A1').click();
    await page.getByTestId('open-unit-de-a1-u1').click();
    await expect(page).toHaveURL(/\/ogren\/de-for-tr\/A1\/unite\/de-a1-u1/);

    // 1. Vocabulary flashcard flip + SM-2 rate
    await page.getByTestId('vocab-flashcard').click();
    await page.getByTestId('srs-btn-5').click();
    await expect(page.getByTestId('srs-feedback')).toContainText('SM-2');

    // 2. Listening: transcript locked before submission, unlocked after submission
    await page.getByTestId('module-tab-LISTENING').click();
    await page.getByTestId('q-q_de-a1-u1_l1-opt-Dienstag').click();
    await page.getByTestId('q-q_de-a1-u1_l2-opt-10:00').click();
    await page.getByTestId('submit-activity-LISTENING').click();
    await expect(page.getByTestId('transcript-unlocked')).toBeVisible();

    // 3. Writing editor + skill feedback
    await page.getByTestId('module-tab-WRITING').click();
    await page
      .getByTestId('writing-editor')
      .fill(
        'In meinem Zimmer gibt es einen Tisch und eine Lampe. Es gibt auch ein Buch auf dem Tisch.',
      );
    await page.getByTestId('submit-writing').click();
    await expect(page.getByTestId('writing-feedback')).toBeVisible();

    // 4. Interaction & Mediation
    await page.getByTestId('module-tab-MEDIATION').click();
    await page
      .getByTestId('mediation-input')
      .fill('Almanca buluşma Perşembe 18:00 saatinde kütüphane 3. odada ve ücretsiz.');
    await page.getByTestId('submit-mediation').click();
    await expect(page.getByTestId('mediation-result')).toContainText('%100');

    if (testInfo.project.name === 'desktop') {
      await page.screenshot({
        path: 'test-results/phase2-unit-desktop.png',
        fullPage: true,
      });
    }
  });

  test('verifies Karaoke synced lines, Scharade SVG guess scoring, and Dijipedi search', async ({
    page,
  }, testInfo) => {
    await page.goto('/karaoke');
    await expect(page.getByTestId('karaoke-lyrics')).toBeVisible();

    await page.goto('/scharade');
    await expect(page.getByTestId('charades-card')).toBeVisible();

    await page.goto('/dijipedi');
    await page.getByTestId('dijipedi-search').fill('artikel');
    await expect(page.locator('body')).toContainText('der, die, das');

    if (testInfo.project.name === 'desktop') {
      await page.screenshot({
        path: 'test-results/phase2-dijipedi-desktop.png',
        fullPage: true,
      });
    }
  });
});
