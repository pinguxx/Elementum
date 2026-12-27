import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('<el-bones> auto-generated skeleton boundary', () => {
  test('runtime auto mode extracts bones, snapshot mode prevents height shift, and passes axe-core WCAG 2.2 AA', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/examples/index.html');

    const result = await page.evaluate(async () => {
      const { registerBones, clearBones } = await import('/src/bones.js');
      await import('/src/components/el-bones.js');
      await import('/src/components/el-card.js');
      await import('/src/components/el-avatar.js');
      await import('/src/components/el-button.js');

      const host = document.createElement('main');
      host.style.cssText = 'max-width:480px;margin:24px auto;padding:16px;display:grid;gap:24px;';
      host.innerHTML = `
        <h1 style="font-size:1.25rem;margin:0;">Bones E2E</h1>
        <el-bones id="auto-demo" auto loading>
          <el-card style="padding:16px;">
            <div style="display:flex;gap:12px;align-items:center;">
              <el-avatar initials="EL"></el-avatar>
              <div>
                <div style="font-weight:600;">Elementum Bones</div>
                <div style="font-size:0.875rem;">Auto-measured layout skeleton</div>
              </div>
            </div>
            <el-button variant="primary" style="margin-top:12px;">Open</el-button>
          </el-card>
        </el-bones>

        <el-bones id="snap-demo" name="hero-card" loading></el-bones>
      `;
      document.body.innerHTML = '';
      document.body.appendChild(host);

      registerBones('hero-card', {
        breakpoints: {
          375: { w: 343, h: 160, bones: [[5, 16, 20, 40, 9999], [30, 18, 60, 16, 4], [5, 76, 85, 14, 4]] },
          1280: { w: 448, h: 140, bones: [[4, 16, 10, 40, 9999], [18, 18, 50, 16, 4], [4, 72, 75, 14, 4]] },
        },
      });

      const autoEl = document.getElementById('auto-demo');
      const snapEl = document.getElementById('snap-demo');

      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const autoSnap = autoEl.measureNow();
      await new Promise((r) => requestAnimationFrame(r));

      const autoBoneCount = autoEl.shadowRoot.querySelectorAll('.bone').length;
      const snapBoneCount = snapEl.shadowRoot.querySelectorAll('.bone').length;
      const snapLoadingHeight = snapEl.getBoundingClientRect().height;

      // Resolve snap-demo content with matching height and toggle loading off
      snapEl.innerHTML = '<div style="height:160px;padding:16px;box-sizing:border-box;">Loaded content</div>';
      snapEl.removeAttribute('loading');
      await new Promise((r) => requestAnimationFrame(r));
      const snapLoadedHeight = snapEl.getBoundingClientRect().height;

      // Re-enable loading for axe-core audit of active skeleton state
      snapEl.setAttribute('loading', '');
      await new Promise((r) => requestAnimationFrame(r));

      clearBones('hero-card');
      // Re-register so dark-mode audit also sees active bones
      registerBones('hero-card', {
        w: 448,
        h: 140,
        bones: [[4, 16, 10, 40, 9999], [18, 18, 50, 16, 4]],
      });

      return {
        autoBonesExtracted: autoSnap?.bones?.length || 0,
        autoBoneCount,
        snapBoneCount,
        snapLoadingHeight,
        snapLoadedHeight,
      };
    });

    expect(result.autoBonesExtracted).toBeGreaterThanOrEqual(3);
    expect(result.autoBoneCount).toBeGreaterThanOrEqual(3);
    expect(result.snapBoneCount).toBe(3);
    expect(Math.abs(result.snapLoadingHeight - result.snapLoadedHeight)).toBeLessThanOrEqual(2);

    // Light mode axe-core WCAG 2.2 AA
    const lightAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const lightSevere = lightAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(lightSevere, `Light mode axe violations: ${JSON.stringify(lightSevere, null, 2)}`).toEqual([]);

    // Dark mode axe-core WCAG 2.2 AA
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const darkAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const darkSevere = darkAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(darkSevere, `Dark mode axe violations: ${JSON.stringify(darkSevere, null, 2)}`).toEqual([]);

    expect(errors).toEqual([]);
  });
});
