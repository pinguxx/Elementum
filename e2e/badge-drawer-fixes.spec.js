import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Regression fixes (#46 el-drawer, #47 el-badge)', () => {
  test('el-drawer close button is >=44x44px at 390x844 mobile viewport and exposes part="close-button"', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/examples/index.html');

    const box = await page.evaluate(async () => {
      await import('/src/components/el-drawer.js');
      document.body.innerHTML = '<el-drawer id="d" open heading="Mobile Drawer"><p>Body</p></el-drawer>';
      const drawer = document.getElementById('d');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const closeBtn = drawer.shadowRoot.querySelector('button[part="close-button"]');
      const titleEl = drawer.shadowRoot.querySelector('h2[part="title"]');
      const rect = closeBtn?.getBoundingClientRect();
      return {
        hasTitlePart: Boolean(titleEl),
        hasClosePart: Boolean(closeBtn),
        width: rect?.width || 0,
        height: rect?.height || 0,
      };
    });

    expect(box.hasTitlePart).toBe(true);
    expect(box.hasClosePart).toBe(true);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  });

  test('el-badge variant="secondary" passes WCAG 2.2 AA color-contrast in light and dark modes', async ({ page }) => {
    await page.goto('/examples/index.html');

    await page.evaluate(async () => {
      await import('/src/components/el-badge.js');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.innerHTML = '<main style="padding:24px;"><h1>Badge Contrast</h1><el-badge variant="secondary">Central Mexico (CDMX)</el-badge></main>';
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });

    const lightAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(lightAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const darkAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
  });
});
