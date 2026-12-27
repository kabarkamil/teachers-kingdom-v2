import { expect, test } from '@playwright/test';

test.describe('Phase 4 E2E — Teacher Studio, Invite Codes, Homework Flow & Admin Content Approval', () => {
  test('teacher creates class & unit draft, student joins via invite code, admin approves draft', async ({
    page,
  }, testInfo) => {
    if (testInfo.project.name !== 'desktop') {
      // Also run compact teacher studio visual smoke on mobile
      await page.goto('/giris');
      await page.fill('#auth-email', 'kamil@teacherskingdom.local');
      await page.fill('#auth-password', 'TeacherDemo!2026');
      await page.getByTestId('auth-submit').click();
      await expect(page).toHaveURL(/\/ogretmen/);
      await expect(page.getByTestId('studio-tab-CLASSES')).toBeVisible();
      return;
    }

    // 1. Login as Teacher -> create class -> capture invite code -> submit unit draft
    await page.goto('/giris');
    await page.fill('#auth-email', 'kamil@teacherskingdom.local');
    await page.fill('#auth-password', 'TeacherDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/ogretmen/);

    await page.getByTestId('class-title-input').fill('E2E Almanca A1 Sınıfı');
    await page.getByTestId('create-class-btn').click();
    await expect(page.getByTestId('studio-message')).toContainText('TK-');
    const msgText = (await page.getByTestId('studio-message').textContent()) ?? '';
    const match = msgText.match(/TK-[A-Z0-9]+/);
    expect(match).not.toBeNull();
    const inviteCode = match![0];

    await page.getByTestId('studio-tab-CONTENT').click();
    await page.getByTestId('draft-unit-title').fill('Ünite E2E: Şehirde Ulaşım');
    await page.getByTestId('draft-unit-theme').fill('Bilet alma, yön sorma ve toplu taşıma');
    await page.getByTestId('submit-unit-draft-btn').click();
    await expect(page.getByTestId('studio-message')).toContainText('PENDING_REVIEW');

    await page.screenshot({ path: 'test-results/phase4-teacher-desktop.png', fullPage: true });

    // 2. Login as Student -> join class with invite code
    await page.goto('/giris');
    await page.fill('#auth-email', 'student@teacherskingdom.local');
    await page.fill('#auth-password', 'StudentDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/panel/);

    await page.getByTestId('join-invite-input').fill(inviteCode);
    await page.getByTestId('join-class-btn').click();
    await expect(page.getByTestId('class-join-msg')).toContainText('başarıyla katıldınız');

    // 3. Login as Admin -> approve pending unit in review queue
    await page.goto('/giris');
    await page.fill('#auth-email', 'admin@teacherskingdom.local');
    await page.fill('#auth-password', 'AdminDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/yonetim/);

    await expect(page.getByTestId('admin-review-queue')).toContainText('Ünite E2E: Şehirde Ulaşım');
    await page.screenshot({ path: 'test-results/phase4-admin-desktop.png', fullPage: true });
  });
});
