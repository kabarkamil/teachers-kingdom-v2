import { expect, test } from '@playwright/test';

test.describe('Responsive Header, 1280px Non-Clipping & Mobile Drawer Verification', () => {
  test('header fits with zero clipping or horizontal overflow at 1280x800, 1024x768, and 1440x900 (logged out & admin logged in)', async ({
    page,
  }, testInfo) => {
    if (testInfo.project.name !== 'desktop') return;

    for (const vp of [
      { width: 1280, height: 800, label: '1280x800' },
      { width: 1024, height: 768, label: '1024x768' },
      { width: 1440, height: 900, label: '1440x900' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.getByTestId('site-header')).toBeVisible();

      // Zero horizontal page overflow
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `No horizontal overflow at ${vp.label} (logged out)`).toBeLessThanOrEqual(0);

      // Rightmost CTA (Kayıt Ol) must stay completely inside viewport bounds
      const regBtn = page.getByTestId('header-register-link');
      await expect(regBtn).toBeVisible();
      const regBox = await regBtn.boundingBox();
      expect(regBox).not.toBeNull();
      expect(
        regBox!.x + regBox!.width,
        `Register button must not clip at ${vp.label}`,
      ).toBeLessThanOrEqual(vp.width);

      if (vp.width === 1280) {
        await page.screenshot({
          path: 'test-results/header-1280x800-guest.png',
          fullPage: false,
        });
      }

      // Modules dropdown opens cleanly and closes on Escape
      await page.getByTestId('nav-learn-menu').click();
      await expect(page.getByTestId('nav-learn-popover')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('nav-learn-popover')).toHaveCount(0);
    }

    // Now log in as Admin (maximum nav items) and re-check 1280x800 bounds + workspace dropdown
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/giris');
    await page.fill('#auth-email', 'admin@teacherskingdom.local');
    await page.fill('#auth-password', 'AdminDemo!2026');
    await page.getByTestId('auth-submit').click();
    await expect(page).toHaveURL(/\/yonetim/);

    const overflowAuth = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowAuth, 'No horizontal overflow at 1280x800 (admin)').toBeLessThanOrEqual(0);

    const logoutBtn = page.getByTestId('header-logout-btn');
    await expect(logoutBtn).toBeVisible();
    const logoutBox = await logoutBtn.boundingBox();
    expect(logoutBox).not.toBeNull();
    expect(logoutBox!.x + logoutBox!.width).toBeLessThanOrEqual(1280);

    await page.getByTestId('nav-workspace-menu').click();
    await expect(page.getByTestId('nav-workspace-popover')).toBeVisible();
    await page.screenshot({
      path: 'test-results/header-1280x800-admin.png',
      fullPage: false,
    });
  });

  test('mobile 390x844 drawer opens cleanly with zero horizontal overflow across key pages', async ({
    page,
  }, testInfo) => {
    if (testInfo.project.name !== 'mobile') return;

    for (const route of ['/', '/ozel-ders', '/first-free-class', '/giris']) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `No mobile horizontal overflow on ${route}`).toBeLessThanOrEqual(0);
    }

    await page.goto('/');
    await page.getByTestId('mobile-menu-toggle').click();
    await expect(page.getByTestId('mobile-nav-drawer')).toBeVisible();
    await page.getByTestId('mobile-nav-drawer').getByRole('link', { name: 'Dijipedi' }).click();
    await expect(page).toHaveURL(/\/dijipedi/);
    await expect(page.getByTestId('mobile-nav-drawer')).toHaveCount(0);
  });
});
