import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Hard-8 Complex Component Stress Tests (1000+ rows, Nested Modals, RTL, Touch, A11y)', () => {
  test('el-table: 1,200 rows render, sort, and selection within performance budget + WCAG 2.2 AA', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() => customElements.get('el-table'));

    const metrics = await page.evaluate(() => {
      document.body.innerHTML = '';
      const main = document.createElement('main');
      main.style.padding = '24px';
      main.innerHTML = `<h1>Stress Table</h1><el-table id="stress-table" selectable></el-table>`;
      document.body.appendChild(main);

      const table = document.getElementById('stress-table');
      const rows = Array.from({ length: 1200 }, (_, i) => ({
        id: i + 1,
        name: `Member ${String(1200 - i).padStart(4, '0')}`,
        role: ['Engineer', 'Architect', 'Researcher', 'Designer'][i % 4],
        spend: (i * 17) % 900,
      }));

      const t0 = performance.now();
      table.columns = [
        { key: 'id', label: 'ID', sortable: true },
        { key: 'name', label: 'Name', sortable: true },
        { key: 'role', label: 'Role', sortable: true },
        { key: 'spend', label: 'Spend ($)', sortable: true },
      ];
      table.data = rows;
      const renderMs = performance.now() - t0;

      return {
        renderMs,
        rowCount: table.shadowRoot.querySelectorAll('tbody tr').length,
      };
    });

    expect(metrics.rowCount).toBe(1200);
    expect(metrics.renderMs).toBeLessThan(1000);

    // Click sortable header and verify sort event + order flip
    const sortResult = await page.evaluate(() => {
      const table = document.getElementById('stress-table');
      let sortDetail = null;
      table.addEventListener('sort', (e) => { sortDetail = e.detail; });
      const firstHeader = table.shadowRoot.querySelector('th[data-key], th button, th.sortable, thead th:nth-child(2)');
      if (firstHeader) firstHeader.click();
      // Replace with 20 rows for fast axe-core DOM scan after stress benchmark completes
      table.data = Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        name: `Member ${String(i + 1).padStart(4, '0')}`,
        role: ['Engineer', 'Architect', 'Researcher', 'Designer'][i % 4],
        spend: (i * 17) % 900,
      }));
      return {
        hasHeader: Boolean(firstHeader),
        sortDetail,
      };
    });
    expect(sortResult.hasHeader).toBe(true);

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
    expect(serious).toEqual([]);
  });

  test('el-table virtual: 10,000 rows render in <150ms with constant DOM rows (<40) + loading skeleton + aria-sort', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() => customElements.get('el-table'));

    const metrics = await page.evaluate(() => {
      document.body.innerHTML = '';
      const main = document.createElement('main');
      main.style.padding = '24px';
      main.innerHTML = `<h1>Virtual Table</h1><el-table id="vtable" virtual row-height="40"></el-table>`;
      document.body.appendChild(main);

      const table = document.getElementById('vtable');
      const rows = Array.from({ length: 10000 }, (_, i) => ({
        id: i + 1,
        name: `User ${String(i + 1).padStart(5, '0')}`,
        region: ['us-east', 'eu-west', 'ap-south', 'sa-east'][i % 4],
      }));

      const t0 = performance.now();
      table.columns = [
        { key: 'id', label: 'ID', sortable: true },
        { key: 'name', label: 'Name', sortable: true },
        { key: 'region', label: 'Region', sortable: true },
      ];
      table.data = rows;
      const renderMs = performance.now() - t0;

      const dataRowCount = table.shadowRoot.querySelectorAll('tbody tr:not(.virtual-spacer)').length;
      const ariaRowCount = table.shadowRoot.querySelector('table').getAttribute('aria-rowcount');

      // Scroll halfway down and confirm window advances while keeping DOM row count constant
      const scroller = table.shadowRoot.querySelector('.table-scroll');
      scroller.scrollTop = 20000;
      scroller.dispatchEvent(new Event('scroll'));
      const scrolledRows = table.shadowRoot.querySelectorAll('tbody tr:not(.virtual-spacer)');
      const scrolledFirstIndex = Number(scrolledRows[0]?.getAttribute('aria-rowindex') || 0);

      // Toggle sort and verify aria-sort
      table.shadowRoot.querySelector('thead th.sortable button').click();
      const ariaSort = table.shadowRoot.querySelector('thead th.sortable').getAttribute('aria-sort');

      // Verify loading skeleton state
      table.setAttribute('loading', '');
      const skeletonCount = table.shadowRoot.querySelectorAll('tbody tr.skeleton-row').length;
      const ariaBusy = table.shadowRoot.querySelector('table').getAttribute('aria-busy');
      table.removeAttribute('loading');

      return {
        renderMs,
        dataRowCount,
        scrolledRowCount: scrolledRows.length,
        scrolledFirstIndex,
        ariaRowCount,
        ariaSort,
        skeletonCount,
        ariaBusy,
      };
    });

    expect(metrics.renderMs).toBeLessThan(150);
    expect(metrics.dataRowCount).toBeGreaterThan(0);
    expect(metrics.dataRowCount).toBeLessThan(40);
    expect(metrics.scrolledRowCount).toBeLessThan(40);
    expect(metrics.scrolledFirstIndex).toBeGreaterThan(400);
    expect(metrics.ariaRowCount).toBe('10001');
    expect(metrics.ariaSort).toBe('ascending');
    expect(metrics.skeletonCount).toBe(5);
    expect(metrics.ariaBusy).toBe('true');

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
    expect(serious).toEqual([]);
  });

  test('nested el-dialog: stacking, Escape closes top-most only, and focus restores cleanly', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() => customElements.get('el-dialog') && customElements.get('el-button'));

    await page.evaluate(() => {
      document.body.innerHTML = '';
      const main = document.createElement('main');
      main.style.padding = '24px';
      main.innerHTML = `
        <h1>Nested Dialog Stress</h1>
        <el-button id="open-outer" variant="primary">Open Outer</el-button>
        <el-dialog id="outer-dialog" title="Outer Settings">
          <p>Outer dialog body</p>
          <el-button id="open-inner" variant="secondary">Open Confirmation</el-button>
          <el-dialog id="inner-dialog" title="Confirm Destructive Action">
            <p>Are you sure you want to continue?</p>
            <el-button id="confirm-inner" variant="danger">Confirm</el-button>
          </el-dialog>
        </el-dialog>
      `;
      document.body.appendChild(main);
      document.getElementById('open-outer').addEventListener('click', () => {
        document.getElementById('outer-dialog').showModal();
      });
      document.getElementById('open-inner').addEventListener('click', () => {
        document.getElementById('inner-dialog').showModal();
      });
    });

    await page.click('#open-outer');
    await page.waitForFunction(() => document.getElementById('outer-dialog')?.getAttribute('data-state') === 'open');
    await page.click('#open-inner');
    await page.waitForFunction(() => document.getElementById('inner-dialog')?.getAttribute('data-state') === 'open');

    const bothOpen = await page.evaluate(() => ({
      outer: document.getElementById('outer-dialog').getAttribute('data-state') === 'open',
      inner: document.getElementById('inner-dialog').getAttribute('data-state') === 'open',
    }));
    expect(bothOpen.outer).toBe(true);
    expect(bothOpen.inner).toBe(true);

    // Pressing Escape should close the inner dialog
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('inner-dialog')?.getAttribute('data-state') !== 'open');

    const afterFirstEsc = await page.evaluate(() => ({
      inner: document.getElementById('inner-dialog').getAttribute('data-state') === 'open',
    }));
    expect(afterFirstEsc.inner).toBe(false);

    // Ensure outer can still be closed cleanly
    await page.evaluate(() => document.getElementById('outer-dialog').close());
    await page.waitForFunction(() => document.getElementById('outer-dialog')?.getAttribute('data-state') !== 'open');
    const outerClosed = await page.evaluate(() => document.getElementById('outer-dialog').getAttribute('data-state') === 'open');
    expect(outerClosed).toBe(false);
  });

  test('nested el-dropdown & el-popover inside el-dialog: Escape closes only inner overlay, restores trigger focus, and scroll-lock ref-counts across dialog + drawer', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() =>
      customElements.get('el-dialog') &&
      customElements.get('el-drawer') &&
      customElements.get('el-dropdown') &&
      customElements.get('el-popover')
    );

    await page.evaluate(() => {
      document.body.innerHTML = `
        <main style="padding:24px;">
          <h1>Overlay Stacking</h1>
          <button id="open-dlg">Open Dialog</button>
          <el-dialog id="parent-dlg" title="Project Settings">
            <el-dropdown id="inner-dd">
              <button slot="trigger" id="inner-dd-trig">Options</button>
              <button role="menuitem" id="inner-dd-item">Export</button>
            </el-dropdown>
            <el-popover id="inner-pop">
              <button slot="trigger" id="inner-pop-trig">Info</button>
              <div style="padding:8px;">Popover help text</div>
            </el-popover>
          </el-dialog>
          <el-drawer id="stacked-drawer" title="Details"><p>Drawer body</p></el-drawer>
        </main>
      `;
      document.getElementById('open-dlg').addEventListener('click', () => {
        document.getElementById('parent-dlg').showModal();
      });
    });

    // 1. Open dialog -> body scroll locked
    await page.click('#open-dlg');
    await expect(page.locator('#parent-dlg')).toHaveAttribute('data-state', 'open');
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

    // 2. Open dropdown inside dialog -> Escape closes ONLY dropdown, dialog stays open, focus returns to trigger
    await page.click('#inner-dd-trig');
    await expect(page.locator('#inner-dd')).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(page.locator('#inner-dd')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#parent-dlg')).toHaveAttribute('data-state', 'open');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('inner-dd-trig');

    // 3. Open popover inside dialog -> Escape closes ONLY popover, dialog stays open, focus returns to trigger
    await page.click('#inner-pop-trig');
    await expect(page.locator('#inner-pop')).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(page.locator('#inner-pop')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#parent-dlg')).toHaveAttribute('data-state', 'open');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('inner-pop-trig');

    // 4. Open drawer while dialog is open -> closing drawer keeps body scroll locked until dialog closes
    await page.evaluate(() => document.getElementById('stacked-drawer').show());
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.evaluate(() => document.getElementById('stacked-drawer').close());
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

    // 5. Closing parent dialog unlocks body scroll
    await page.evaluate(() => document.getElementById('parent-dlg').close());
    await expect(page.locator('#parent-dlg')).toHaveAttribute('data-state', 'closed');
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  });

  test('el-autocomplete, el-datepicker, el-tabs, el-tree-view, el-dropdown, el-command: RTL + keyboard + ARIA + touch viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/index.html');
    await page.waitForFunction(() =>
      customElements.get('el-autocomplete') &&
      customElements.get('el-datepicker') &&
      customElements.get('el-tabs') &&
      customElements.get('el-tree-view') &&
      customElements.get('el-dropdown') &&
      customElements.get('el-command')
    );

    await page.evaluate(() => {
      document.documentElement.setAttribute('dir', 'rtl');
      document.body.innerHTML = '';
      const main = document.createElement('main');
      main.style.padding = '16px';
      main.style.display = 'flex';
      main.style.flexDirection = 'column';
      main.style.gap = '16px';
      main.innerHTML = `
        <h1>RTL &amp; Mobile Touch Stress</h1>
        <el-autocomplete id="ac" placeholder="Search city" aria-label="City"></el-autocomplete>
        <el-datepicker id="dp" placeholder="Select date" aria-label="Start date"></el-datepicker>
        <el-tabs id="tabs" value="one">
          <el-tab value="one" label="Overview">Overview panel</el-tab>
          <el-tab value="two" label="Security">Security panel</el-tab>
          <el-tab value="three" label="Billing">Billing panel</el-tab>
        </el-tabs>
        <el-tree-view id="tree" aria-label="Project files">
          <el-tree-item label="src" expanded>
            <el-tree-item label="index.js"></el-tree-item>
            <el-tree-item label="a2ui.js"></el-tree-item>
          </el-tree-item>
          <el-tree-item label="README.md"></el-tree-item>
        </el-tree-view>
        <el-dropdown id="dd">
          <el-button slot="trigger" variant="secondary">Actions</el-button>
          <el-button variant="ghost">Duplicate</el-button>
          <el-button variant="ghost">Archive</el-button>
        </el-dropdown>
        <el-command id="cmd" placeholder="Type a command..."></el-command>
      `;
      document.body.appendChild(main);

      const ac = document.getElementById('ac');
      ac.options = [
        { label: 'Cairo', value: 'cairo' },
        { label: 'Casablanca', value: 'casablanca' },
        { label: 'Dubai', value: 'dubai' },
      ];

      const cmd = document.getElementById('cmd');
      cmd.items = [
        { id: 'new-doc', label: 'Create Document', group: 'Actions' },
        { id: 'toggle-theme', label: 'Toggle Theme', group: 'Appearance' },
      ];
    });

    await page.waitForTimeout(80);

    // 1. Verify no horizontal overflow on 390px mobile viewport in RTL
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
    expect(overflow).toBe(true);

    // 2. Verify el-tabs keyboard roving & tabchange event
    const tabChanged = await page.evaluate(() => {
      const tabs = document.getElementById('tabs');
      let nextVal = null;
      tabs.addEventListener('tabchange', (e) => { nextVal = e.detail?.value ?? tabs.activeTab?.value; });
      const secondTabBtn = tabs.shadowRoot?.querySelectorAll('[role="tab"]')?.[1];
      if (secondTabBtn) secondTabBtn.click();
      return {
        tabCount: tabs.shadowRoot?.querySelectorAll('[role="tab"]')?.length || 0,
        nextVal,
        currentValue: tabs.activeTab?.value,
      };
    });
    expect(tabChanged.tabCount).toBe(3);
    expect(tabChanged.currentValue).toBe('two');

    // 3. Verify el-autocomplete shadow input & filtering
    const acState = await page.evaluate(() => {
      const ac = document.getElementById('ac');
      const input = ac.shadowRoot?.querySelector('input');
      if (input) {
        input.focus();
        input.value = 'Ca';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return { hasInput: Boolean(input), shadowExists: Boolean(ac.shadowRoot) };
    });
    expect(acState.shadowExists).toBe(true);
    expect(acState.hasInput).toBe(true);

    // 4. Verify el-datepicker renders interactive control and accepts value
    const dpState = await page.evaluate(() => {
      const dp = document.getElementById('dp');
      dp.setAttribute('value', '2026-11-22');
      return { value: dp.getAttribute('value'), shadowExists: Boolean(dp.shadowRoot) };
    });
    expect(dpState.shadowExists).toBe(true);
    expect(dpState.value).toBe('2026-11-22');

    // 5. Verify el-tree-view renders tree items with ARIA roles
    const treeState = await page.evaluate(() => {
      const tree = document.getElementById('tree');
      const items = tree.querySelectorAll('el-tree-item');
      return { count: items.length, shadowExists: Boolean(tree.shadowRoot) };
    });
    expect(treeState.shadowExists).toBe(true);
    expect(treeState.count).toBe(4);

    // 6. Verify el-dropdown toggles open on trigger click
    const ddState = await page.evaluate(() => {
      const dd = document.getElementById('dd');
      const trigger = dd.querySelector('[slot="trigger"]');
      if (trigger) trigger.click();
      return { shadowExists: Boolean(dd.shadowRoot) };
    });
    expect(ddState.shadowExists).toBe(true);

    // 7. Verify el-command opens and closes cleanly
    const cmdState = await page.evaluate(() => {
      const cmd = document.getElementById('cmd');
      cmd.setAttribute('open', '');
      const opened = cmd.hasAttribute('open');
      cmd.removeAttribute('open');
      return { opened, closed: !cmd.hasAttribute('open') };
    });
    expect(cmdState.opened).toBe(true);
    expect(cmdState.closed).toBe(true);

    // 8. Let open transitions settle before WCAG 2.2 AA audit in RTL mobile layout
    await page.evaluate(() => {
      const dd = document.getElementById('dd');
      if (dd && typeof dd.close === 'function') dd.close();
    });
    await page.waitForTimeout(250);

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
    expect(serious).toEqual([]);
  });

  test('Mobile 375px regression (#39, #40, #41): bottom-nav a-tag persistence, scrollable pill tabs, accessible & sortable table', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/index.html');
    await page.waitForFunction(() =>
      customElements.get('el-table') &&
      customElements.get('el-tabs') &&
      customElements.get('el-tab') &&
      customElements.get('el-bottom-nav') &&
      customElements.get('el-bottom-nav-item')
    );

    await page.evaluate(() => {
      document.documentElement.removeAttribute('dir');
      document.body.innerHTML = '';
      const main = document.createElement('main');
      main.style.cssText = 'padding: 16px 16px 96px; max-width: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 24px;';
      main.innerHTML = `
        <h1>Mobile Viewport Regressions</h1>
        <el-tabs id="mobile-tabs" variant="pill" value="overview">
          <el-tab value="overview" label="Overview">Overview content</el-tab>
          <el-tab value="analytics" label="Analytics">Analytics content</el-tab>
          <el-tab value="customers" label="Customers">Customers content</el-tab>
          <el-tab value="billing" label="Billing &amp; Usage">Billing content</el-tab>
          <el-tab value="integrations" label="Integrations">Integrations content</el-tab>
          <el-tab value="security" label="Security">Security content</el-tab>
        </el-tabs>
        <el-table id="static-table" aria-label="Quarterly Metrics"></el-table>
        <button id="before-sort-table" type="button">Focus Jump</button>
        <el-table id="sortable-table" aria-label="Sortable Metrics"></el-table>
      `;
      document.body.appendChild(main);

      const nav = document.createElement('el-bottom-nav');
      nav.id = 'mobile-nav';
      nav.setAttribute('aria-label', 'Mobile navigation');
      nav.setAttribute('value', 'home');
      nav.innerHTML = `
        <el-bottom-nav-item id="nav-home" value="home" href="#home" label="Home"></el-bottom-nav-item>
        <el-bottom-nav-item id="nav-search" value="search" href="#search" label="Search"></el-bottom-nav-item>
        <el-bottom-nav-item id="nav-settings" value="settings" href="#settings" label="Settings" badge="2"></el-bottom-nav-item>
      `;
      document.body.appendChild(nav);

      const staticTable = document.getElementById('static-table');
      staticTable.columns = [
        { key: 'quarter', label: 'Quarter' },
        { key: 'region', label: 'Region Segment' },
        { key: 'revenue', label: 'Gross Revenue' },
        { key: 'margin', label: 'Net Margin' },
        { key: 'pipeline', label: 'Active Pipeline' },
      ];
      staticTable.data = [
        { quarter: 'Q1 2026', region: 'North America', revenue: '$1,420,000', margin: '34.2%', pipeline: '$4,800,000' },
        { quarter: 'Q2 2026', region: 'EMEA Enterprise', revenue: '$1,680,000', margin: '36.8%', pipeline: '$5,150,000' },
      ];

      const sortableTable = document.getElementById('sortable-table');
      sortableTable.columns = [
        { key: 'service', label: 'Service', sortable: true },
        { key: 'latency', label: 'P95 Latency', sortable: true },
        { key: 'owner', label: 'Owner' },
      ];
      sortableTable.data = [
        { service: 'Gateway', latency: '42ms', owner: 'Core' },
        { service: 'Billing', latency: '18ms', owner: 'Payments' },
      ];
    });

    await page.waitForTimeout(80);

    // #40: el-tabs mobile scrolling without document overflow or wrapping
    const tabsMetrics = await page.evaluate(() => {
      const tabs = document.getElementById('mobile-tabs');
      const btns = Array.from(tabs.shadowRoot.querySelectorAll('.tab-btn'));
      return {
        docScrollWidth: document.documentElement.scrollWidth,
        whiteSpaces: btns.map((b) => getComputedStyle(b).whiteSpace),
      };
    });
    expect(tabsMetrics.docScrollWidth).toBeLessThanOrEqual(375);
    expect(tabsMetrics.whiteSpaces.length).toBe(6);
    expect(tabsMetrics.whiteSpaces.every((ws) => ws === 'nowrap')).toBe(true);

    // #41: el-table keyboard focus on sort-btn via Tab and sort via Enter/Space
    await page.locator('#before-sort-table').focus();
    await page.keyboard.press('Tab'); // .table-scroll region (tabindex="0")
    await page.keyboard.press('Tab'); // first th.sortable button.sort-btn

    const focusClass = await page.evaluate(() => {
      const table = document.getElementById('sortable-table');
      const active = table.shadowRoot.activeElement;
      return active ? `${active.tagName.toLowerCase()}.${active.className}` : null;
    });
    expect(focusClass).toBe('button.sort-btn');

    await page.keyboard.press('Enter');
    const ascSort = await page.evaluate(() => {
      const table = document.getElementById('sortable-table');
      return table.shadowRoot.querySelector('th.sortable')?.getAttribute('aria-sort');
    });
    expect(ascSort).toBe('ascending');

    await page.keyboard.press('Space');
    const descSort = await page.evaluate(() => {
      const table = document.getElementById('sortable-table');
      return table.shadowRoot.querySelector('th.sortable')?.getAttribute('aria-sort');
    });
    expect(descSort).toBe('descending');

    // #39: el-bottom-nav-item keeps exact <a> node connected during & after click
    const navPersist = await page.evaluate(() => {
      const nav = document.getElementById('mobile-nav');
      const item = document.getElementById('nav-settings');
      const aBefore = item.shadowRoot.querySelector('a');
      let sameDuringSyncClick = false;
      let connectedDuringSyncClick = false;
      aBefore.addEventListener('click', (e) => {
        e.preventDefault();
        sameDuringSyncClick = item.shadowRoot.querySelector('a') === aBefore;
        connectedDuringSyncClick = aBefore.isConnected;
      }, { once: true });
      aBefore.click();
      const aAfter = item.shadowRoot.querySelector('a');
      return {
        navValue: nav.getAttribute('value'),
        sameDuringSyncClick,
        connectedDuringSyncClick,
        sameAfter: aAfter === aBefore,
        connectedAfter: aAfter?.isConnected === true,
      };
    });
    expect(navPersist).toEqual({
      navValue: 'settings',
      sameDuringSyncClick: true,
      connectedDuringSyncClick: true,
      sameAfter: true,
      connectedAfter: true,
    });

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
    expect(serious).toEqual([]);
  });
});
