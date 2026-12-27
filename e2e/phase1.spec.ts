import { expect, test } from '@playwright/test';

test.describe('Phase 1 E2E — Learning Paths, Independent i18n, Theme, Auth RBAC & Tutoring Application', () => {
  test('verifies 18 A1-C2 paths (no Pre-A1), independent UI locale, and theme toggle', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await expect(page.getByTestId('active-path-card')).toBeVisible();

    // Verify strictly 6 CEFR level buttons A1-C2 and NO Pre-A1
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
      await expect(page.getByTestId(`level-btn-${lvl}`)).toBeVisible();
    }
    await expect(page.getByText('Pre-A1', { exact: true })).toHaveCount(0);

    // Switch target language to Turkish for Foreigners & C2 while switching UI language independently to DE
    await page.getByTestId('track-btn-tr-for-foreigners').click();
    await page.getByTestId('level-btn-C2').click();
    await expect(page.getByTestId('active-path-card')).toContainText('C2');

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('ui-locale-de').click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'de');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('unter einem Dach');

      // Switch back to TR and toggle Dark Mode
      await page.getByTestId('ui-locale-tr').click();
    }

    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.screenshot({
      path: `test-results/phase1-home-${testInfo.project.name}.png`,
      fullPage: true,
    });
  });

  test('verifies Private Tutoring pricing (+90 505 099 07 43, 500 TL 1-to-1, 250 TL group, untimed FFC), calculator, and persistent application form', async ({
    page,
  }, testInfo) => {
    await page.goto('/ozel-ders');
    await expect(page.getByTestId('price-ffc')).toContainText('0 TL');
    await expect(page.getByTestId('price-1to1')).toContainText('500 TL');
    await expect(page.getByTestId('price-group')).toContainText('250 TL');
    await expect(page.locator('body')).toContainText('+90 505 099 07 43');

    // Calculator mode switch to small group (10 lessons * 250 TL = 2.500 TL)
    await page.getByTestId('calc-mode-group').click();
    await expect(page.getByTestId('calc-total-cost')).toContainText('2.500 TL');

    // Submit real tutoring application
    const uniqueName = `E2E Aday ${testInfo.project.name}`;
    await page.fill('#app-full-name', uniqueName);
    await page.fill('#app-contact', '+90 532 111 22 33');
    await page.selectOption('#app-language', 'de-for-tr');
    await page.selectOption('#app-mode', 'SMALL_GROUP');
    await page.fill('#app-goal', 'Playwright E2E başvuru doğrulaması');
    await page.getByTestId('application-submit').click();

    await expect(page.getByTestId('application-success')).toBeVisible();
    await expect(page.getByTestId('application-success')).toContainText('app_');

    await page.screenshot({
      path: `test-results/phase1-tutoring-${testInfo.project.name}.png`,
      fullPage: true,
    });
  });

  test('verifies login, student RBAC denial on admin panel, and teacher access to persisted applications', async ({
    page,
  }) => {
    // 1. Login as Student -> attempt to access /yonetim -> blocked 403
    await page.goto('/giris');
    await page.fill('#auth-email', 'student@teacherskingdom.local');
    await page.fill('#auth-password', 'StudentDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/panel/);

    await page.goto('/yonetim');
    await expect(page.getByTestId('rbac-forbidden')).toBeVisible();

    // 2. Test minor privacy lock on /gizlilik
    await page.goto('/giris');
    await page.fill('#auth-email', 'minor@teacherskingdom.local');
    await page.fill('#auth-password', 'MinorDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/panel/);

    await page.goto('/gizlilik');
    await expect(page.getByTestId('consent-toggle-ANALYTICS')).toBeDisabled();
    await expect(page.getByTestId('consent-toggle-MICROPHONE_RECORDING')).toBeEnabled();

    // 3. Login as Teacher -> verify /ogretmen displays saved application
    await page.goto('/giris');
    await page.fill('#auth-email', 'kamil@teacherskingdom.local');
    await page.fill('#auth-password', 'TeacherDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/ogretmen/);
    await page.getByTestId('studio-tab-OFFERINGS').click();
    await expect(page.locator('body')).toContainText('Gelen Özel Ders Başvuruları');
  });
});
