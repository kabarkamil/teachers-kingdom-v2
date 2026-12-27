import { expect, test } from '@playwright/test';

test.describe('Phase 5 E2E — First Free Class 6 Books / 60 Sections / Separate Locked Key & Operations', () => {
  test('navigates 6 FFC books, completes Stage 3 & 5 exercises, unlocks separate Answer Key + 3.5 script, and creates untimed FFC booking', async ({
    page,
  }, testInfo) => {
    await page.goto('/first-free-class');
    await expect(page.getByTestId('ffc-book-de-a1-a2-tr')).toBeVisible();
    await expect(page.getByTestId('ffc-book-en-b1-plus-en')).toBeVisible();
    await expect(page.getByTestId('ffc-book-tr-b1-plus-tr')).toBeVisible();

    // Complete Stage 3 (3.2 & 3.3)
    await page.getByTestId('ffc-stage-3').click();
    await page.getByTestId('ffc-opt-3.2-arbeitet').click();
    await page.getByTestId('ffc-opt-3.3-Wasser').click();

    // Complete Stage 5 (5.5 & 5.6)
    await page.getByTestId('ffc-stage-5').click();
    await page.getByTestId('ffc-opt-5.5-einen').click();
    await page.getByTestId('ffc-opt-5.6-Es gibt keinen Stuhl im Zimmer.').click();

    // Submit & unlock separate Answer Key + 3.5 Listening script
    await page.getByTestId('ffc-unlock-key-btn').click();
    await expect(page.getByTestId('ffc-answer-key-unlocked')).toBeVisible();
    await expect(page.getByTestId('ffc-answer-key-unlocked')).toContainText('Dienstag');

    if (testInfo.project.name === 'desktop') {
      await page.screenshot({ path: 'test-results/phase5-ffc-desktop.png', fullPage: true });
    }

    // Login as Teacher -> Operations panel -> create untimed First Free Class booking
    await page.goto('/giris');
    await page.fill('#auth-email', 'kamil@teacherskingdom.local');
    await page.fill('#auth-password', 'TeacherDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/ogretmen/);
    await page.goto('/operasyon');

    await page.getByTestId('ops-create-booking-btn').click();
    await expect(page.getByTestId('ops-message')).toContainText('Süre sınırı yok');

    if (testInfo.project.name === 'desktop') {
      await page.screenshot({ path: 'test-results/phase5-ops-desktop.png', fullPage: true });
    }
  });
});
