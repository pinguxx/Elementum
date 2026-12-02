import { test, expect } from '@playwright/test';

test.describe('Stateful Component Pointer & Keyboard State Transitions (#19)', () => {
  test('verifies real pointer and keyboard transitions across form controls, groups, pickers, disclosures, overlays, and navigation', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() => Boolean(
      customElements.get('el-checkbox-card') &&
      customElements.get('el-otp-input') &&
      customElements.get('el-rating') &&
      customElements.get('el-toggle-group') &&
      customElements.get('el-bottom-nav')
    ));

    await page.evaluate(() => {
      document.body.innerHTML = `
        <main style="padding: 24px; display: grid; gap: 20px; max-width: 720px;">
          <!-- 1. el-checkbox-card -->
          <el-checkbox-card id="st-check-card" name="addons" value="audit">Audit Logging</el-checkbox-card>

          <!-- 2. el-radio-group -->
          <el-radio-group id="st-radio-group" name="tier" value="starter">
            <el-radio id="st-r1" value="starter">Starter</el-radio>
            <el-radio id="st-r2" value="pro">Pro</el-radio>
            <el-radio id="st-r3" value="enterprise">Enterprise</el-radio>
          </el-radio-group>

          <!-- 3. el-radio-card-group -->
          <el-radio-card-group id="st-rc-group" name="region" value="us">
            <el-radio-card id="st-rc1" value="us">US East</el-radio-card>
            <el-radio-card id="st-rc2" value="eu">EU West</el-radio-card>
          </el-radio-card-group>

          <!-- 4. el-rating -->
          <el-rating id="st-rating" max="5" value="2"></el-rating>

          <!-- 5. el-otp-input -->
          <el-otp-input id="st-otp" length="4"></el-otp-input>

          <!-- 6. el-toggle-group (single & multiple) -->
          <el-toggle-group id="st-tg-single" type="single" value="left">
            <el-toggle id="st-t1" value="left">Left</el-toggle>
            <el-toggle id="st-t2" value="center">Center</el-toggle>
          </el-toggle-group>
          <el-toggle-group id="st-tg-multi" type="multiple" value="bold">
            <el-toggle id="st-tm1" value="bold">Bold</el-toggle>
            <el-toggle id="st-tm2" value="italic">Italic</el-toggle>
          </el-toggle-group>

          <!-- 7. el-segmented-control -->
          <el-segmented-control id="st-seg" value="day" options='[{"value":"day","label":"Day"},{"value":"week","label":"Week"},{"value":"month","label":"Month"}]'></el-segmented-control>

          <!-- 8. el-number-field -->
          <el-number-field id="st-num" value="5" min="0" max="10" step="1" aria-label="Quantity"></el-number-field>

          <!-- 9. el-slider -->
          <el-slider id="st-slider" value="40" min="0" max="100" step="10" aria-label="Volume"></el-slider>

          <!-- 10. el-pagination -->
          <el-pagination id="st-page" total="50" page-size="10" page="1"></el-pagination>

          <!-- 11. AI Disclosures: el-reasoning-card & el-sources -->
          <el-reasoning-card id="st-reason" summary="Analyzed 3 invariants">
            Step 1: Verified reactive DAG.
          </el-reasoning-card>
          <el-sources id="st-sources"></el-sources>

          <!-- 12. el-streaming-text -->
          <el-streaming-text id="st-stream"></el-streaming-text>

          <!-- 13. el-popover -->
          <el-popover id="st-pop">
            <el-button id="st-pop-trig" slot="trigger" variant="secondary">Inspect</el-button>
            <div id="st-pop-body">Popover details</div>
          </el-popover>

          <!-- 14. el-bottom-nav -->
          <el-bottom-nav id="st-bnav" value="home">
            <el-bottom-nav-item id="st-bn1" value="home" label="Home"></el-bottom-nav-item>
            <el-bottom-nav-item id="st-bn2" value="alerts" label="Alerts" badge="4"></el-bottom-nav-item>
          </el-bottom-nav>
        </main>
      `;

      document.getElementById('st-sources').sources = [
        { title: 'Elementum Docs', url: 'https://elementum-sage.vercel.app/docs.html' },
      ];

      window.__events = [];
      for (const [id, ev] of [
        ['st-check-card', 'change'],
        ['st-radio-group', 'change'],
        ['st-rating', 'change'],
        ['st-otp', 'complete'],
        ['st-seg', 'change'],
        ['st-num', 'change'],
        ['st-page', 'pagechange'],
        ['st-stream', 'stream-start'],
        ['st-stream', 'stream-end'],
        ['st-bnav', 'change'],
      ]) {
        document.getElementById(id).addEventListener(ev, (e) => {
          window.__events.push({ id, type: ev, detail: e.detail });
        });
      }
    });

    // 1. el-checkbox-card: click toggles checked
    await page.locator('#st-check-card').click();
    await expect(page.locator('#st-check-card')).toHaveAttribute('checked', '');
    await page.locator('#st-check-card').click();
    await expect(page.locator('#st-check-card')).not.toHaveAttribute('checked', '');

    // 2. el-radio-group: click selects 'pro'
    await page.locator('#st-r2').click();
    await expect(page.locator('#st-radio-group')).toHaveAttribute('value', 'pro');

    // 3. el-radio-card-group: click selects 'eu'
    await page.locator('#st-rc2').click();
    await expect(page.locator('#st-rc-group')).toHaveAttribute('value', 'eu');

    // 4. el-rating: click 4th star
    await page.evaluate(() => {
      const stars = document.getElementById('st-rating').shadowRoot.querySelectorAll('.star-btn');
      stars[3].click();
    });
    const ratingVal = await page.evaluate(() => Number(document.getElementById('st-rating').value?.value ?? document.getElementById('st-rating').getAttribute('value')));
    expect(ratingVal).toBe(4);

    // 5. el-otp-input: type 4 digits and verify complete event
    await page.evaluate(() => {
      const inputs = document.getElementById('st-otp').shadowRoot.querySelectorAll('input');
      inputs[0].focus();
    });
    await page.keyboard.type('4829');
    const otpComplete = await page.evaluate(() => window.__events.find((e) => e.id === 'st-otp' && e.type === 'complete'));
    expect(otpComplete?.detail?.value).toBe('4829');

    // 6. el-toggle-group: single switches, multiple accumulates
    await page.locator('#st-t2').click();
    await expect(page.locator('#st-t2')).toHaveAttribute('pressed', '');
    await expect(page.locator('#st-t1')).not.toHaveAttribute('pressed', '');
    await page.locator('#st-tm2').click();
    await expect(page.locator('#st-tm1')).toHaveAttribute('pressed', '');
    await expect(page.locator('#st-tm2')).toHaveAttribute('pressed', '');

    // 7. el-segmented-control: click second segment
    await page.evaluate(() => {
      const btns = document.getElementById('st-seg').shadowRoot.querySelectorAll('button');
      btns[1].click();
    });
    const segEvent = await page.evaluate(() => window.__events.find((e) => e.id === 'st-seg'));
    expect(segEvent?.detail?.value).toBe('week');

    // 8. el-number-field: increment button updates value 5 -> 6
    await page.evaluate(() => {
      const inc = document.getElementById('st-num').shadowRoot.querySelector('button[aria-label*="Increase"], button[aria-label*="Increment"], button:last-of-type');
      inc.click();
    });
    const numVal = await page.evaluate(() => Number(document.getElementById('st-num').value?.value ?? document.getElementById('st-num').getAttribute('value')));
    expect(numVal).toBe(6);

    // 9. el-slider: ArrowRight increases value
    await page.evaluate(() => {
      document.getElementById('st-slider').focus();
    });
    await page.keyboard.press('ArrowRight');
    const sliderVal = await page.evaluate(() => Number(document.getElementById('st-slider').value?.value ?? document.getElementById('st-slider').getAttribute('value')));
    expect(sliderVal).toBeGreaterThanOrEqual(50);

    // 10. el-pagination: click page 2 button
    await page.evaluate(() => {
      const btns = [...document.getElementById('st-page').shadowRoot.querySelectorAll('button')];
      const p2 = btns.find((b) => b.textContent.trim() === '2');
      p2.click();
    });
    const pageEvent = await page.evaluate(() => window.__events.find((e) => e.id === 'st-page'));
    expect(pageEvent?.detail?.page).toBe(2);

    // 11. el-reasoning-card & el-sources: click toggles open state
    await page.evaluate(() => {
      document.getElementById('st-reason').shadowRoot.querySelector('button').click();
      document.getElementById('st-sources').shadowRoot.querySelector('button').click();
    });
    const disclosuresOpen = await page.evaluate(() => ({
      reason: Boolean(document.getElementById('st-reason').open?.value ?? document.getElementById('st-reason').hasAttribute('open')),
      sources: Boolean(document.getElementById('st-sources').expanded?.value ?? document.getElementById('st-sources').hasAttribute('open')),
    }));
    expect(disclosuresOpen.reason).toBe(true);
    expect(disclosuresOpen.sources).toBe(true);

    // 12. el-streaming-text: setting text auto-starts streaming, finish() completes
    const streamResult = await page.evaluate(() => {
      const el = document.getElementById('st-stream');
      el.setAttribute('text', 'Verified stream.');
      el.finish();
      return el.shadowRoot.textContent.trim();
    });
    expect(streamResult).toContain('Verified stream.');
    const streamEvents = await page.evaluate(() => window.__events.filter((e) => e.id === 'st-stream').map((e) => e.type));
    expect(streamEvents).toEqual(['stream-start', 'stream-end']);

    // 13. el-popover: trigger opens, Escape closes
    await page.locator('#st-pop-trig').click();
    await expect(page.locator('#st-pop')).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(page.locator('#st-pop')).toHaveAttribute('data-state', 'closed');

    // 14. el-bottom-nav: click second item updates value & emits change
    await page.locator('#st-bn2').click();
    await expect(page.locator('#st-bnav')).toHaveAttribute('value', 'alerts');
    const bnavEvent = await page.evaluate(() => window.__events.find((e) => e.id === 'st-bnav'));
    expect(bnavEvent?.detail?.value).toBe('alerts');
  });

  test('el-dropdown roving focus + typeahead and el-select multi-char type-to-select', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() => customElements.get('el-dropdown') && customElements.get('el-select'));

    await page.evaluate(() => {
      document.body.innerHTML = `
        <main style="padding:24px; display:flex; flex-direction:column; gap:16px;">
          <el-dropdown id="kb-dd">
            <button slot="trigger" id="kb-trig">Menu</button>
            <button role="menuitem" id="kb-m1">Archive</button>
            <button role="menuitem" id="kb-m2">Duplicate</button>
            <button role="menuitem" id="kb-m3">Share</button>
          </el-dropdown>
          <el-select id="kb-sel" aria-label="Country"></el-select>
        </main>
      `;
      document.getElementById('kb-sel').setAttribute(
        'options',
        JSON.stringify([
          { label: 'Brazil', value: 'br' },
          { label: 'Cameroon', value: 'cm' },
          { label: 'Canada', value: 'ca' },
        ])
      );
    });

    // Dropdown: ArrowDown opens + focuses first item, ArrowDown moves to Duplicate, typing 's' jumps to Share, Escape restores trigger focus
    await page.locator('#kb-trig').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#kb-dd')).toHaveAttribute('data-state', 'open');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('kb-m1');

    await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('kb-m2');

    await page.keyboard.press('s');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('kb-m3');

    await page.keyboard.press('Escape');
    await expect(page.locator('#kb-dd')).toHaveAttribute('data-state', 'closed');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('kb-trig');

    // Select: typing "can" selects Canada and updates aria-activedescendant
    await page.evaluate(() => document.getElementById('kb-sel').shadowRoot.querySelector('select').focus());
    await page.keyboard.type('can');
    const selState = await page.evaluate(() => {
      const el = document.getElementById('kb-sel');
      const nativeSel = el.shadowRoot.querySelector('select');
      return {
        value: el.value.value,
        activeDescendant: nativeSel.getAttribute('aria-activedescendant'),
      };
    });
    expect(selState.value).toBe('ca');
    expect(selState.activeDescendant).toBe('opt-2');
  });
});

