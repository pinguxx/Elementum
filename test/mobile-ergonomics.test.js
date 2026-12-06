import '../test-helpers/setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/components/el-drawer.js';
import '../src/components/el-bottom-nav.js';
import '../src/components/el-popover.js';

test('<el-drawer> supports responsive inline-at and mode="auto" foldable switching (#9)', () => {
  const origMatchMedia = window.matchMedia;
  const listeners = new Map();
  let matchesWide = false;

  try {
    window.matchMedia = (query) => {
      const mql = {
        media: query,
        get matches() {
          return query.includes('680px') ? matchesWide : false;
        },
        addEventListener: (_ev, fn) => listeners.set(query, fn),
        removeEventListener: () => listeners.delete(query),
      };
      return mql;
    };

    const drawer = document.createElement('el-drawer');
    drawer.setAttribute('inline-at', '680px');
    drawer.setAttribute('heading', 'Filters');
    document.body.appendChild(drawer);

    assert.equal(drawer.isInline.value, false);
    assert.equal(drawer.getAttribute('data-mode'), 'overlay');

    let modeEvent = null;
    drawer.addEventListener('modechange', (e) => { modeEvent = e.detail; });

    matchesWide = true;
    listeners.get('(min-width: 680px)')?.();
    assert.equal(drawer.isInline.value, true);
    assert.equal(drawer.getAttribute('data-mode'), 'inline');
    assert.deepEqual(modeEvent, { mode: 'inline' });

    // Explicit mode="overlay" overrides
    drawer.setAttribute('mode', 'overlay');
    assert.equal(drawer.isInline.value, false);
    assert.equal(drawer.getAttribute('data-mode'), 'overlay');

    // Explicit mode="inline" pins immediately
    drawer.setAttribute('mode', 'inline');
    assert.equal(drawer.isInline.value, true);
    assert.equal(drawer.getAttribute('data-mode'), 'inline');

    drawer.remove();
  } finally {
    window.matchMedia = origMatchMedia;
  }
});

test('<el-bottom-nav> and <el-bottom-nav-item> support aria-current, 99+ badge cap, selection, and arrow navigation (#10)', () => {
  const nav = document.createElement('el-bottom-nav');
  nav.setAttribute('value', 'home');
  nav.setAttribute('fixed', '');
  nav.innerHTML = `
    <el-bottom-nav-item value="home" label="Home"></el-bottom-nav-item>
    <el-bottom-nav-item value="inbox" label="Inbox" badge="142"></el-bottom-nav-item>
    <el-bottom-nav-item value="docs" label="Docs" href="javascript:alert(1)"></el-bottom-nav-item>
  `;
  document.body.appendChild(nav);

  const items = nav.querySelectorAll('el-bottom-nav-item');
  assert.equal(items.length, 3);
  assert.equal(items[0].hasAttribute('active'), true);
  assert.equal(items[0].shadowRoot.querySelector('.nav-item').getAttribute('aria-current'), 'page');
  assert.equal(items[1].shadowRoot.querySelector('.badge').textContent, '99+');
  // Unsafe javascript: href is neutralized to '#'
  assert.equal(items[2].shadowRoot.querySelector('a.nav-item').getAttribute('href'), '#');

  let changedTo = null;
  nav.addEventListener('change', (e) => { changedTo = e.detail.value; });
  items[1].shadowRoot.querySelector('button.nav-item').click();

  assert.equal(changedTo, 'inbox');
  assert.equal(nav.getAttribute('value'), 'inbox');
  assert.equal(items[1].hasAttribute('active'), true);
  assert.equal(items[0].hasAttribute('active'), false);

  // Keyboard arrow navigation
  nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));

  nav.remove();
});

test('<el-popover> trigger="hover long-press" opens on fine-pointer hover and 380ms touch long-press with >10px scroll cancellation (#11)', async () => {
  const origMatchMedia = window.matchMedia;
  try {
    window.matchMedia = (q) => ({ matches: q.includes('hover: hover') });

    const pop = document.createElement('el-popover');
    pop.setAttribute('trigger', 'hover long-press');
    pop.innerHTML = `<button slot="trigger">Info</button><div slot="content">Details</div>`;
    document.body.appendChild(pop);

    const trigger = pop.shadowRoot.querySelector('.trigger-wrapper');

    // Fine-pointer mouse hover opens immediately
    trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', bubbles: true }));
    assert.equal(pop.isOpen.value, true);
    pop.close();
    assert.equal(pop.isOpen.value, false);

    // Touch pointerenter does NOT open hover
    trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch', bubbles: true }));
    assert.equal(pop.isOpen.value, false);

    // Touch long-press canceled when finger moves > 10px (scrolling)
    trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 50, clientY: 50, bubbles: true }));
    trigger.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: 50, clientY: 75, bubbles: true }));
    await new Promise((r) => setTimeout(r, 420));
    assert.equal(pop.isOpen.value, false);

    // Touch long-press without scroll movement opens after 380ms
    trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 50, clientY: 50, bubbles: true }));
    await new Promise((r) => setTimeout(r, 420));
    assert.equal(pop.isOpen.value, true);

    pop.remove();
  } finally {
    window.matchMedia = origMatchMedia;
  }
});

test('<el-otp-input> supports mobile OS SMS autofill (autocomplete="one-time-code" and multi-char input distribution)', async () => {
  await import('../src/components/el-otp-input.js');
  const otp = document.createElement('el-otp-input');
  otp.setAttribute('length', '6');
  document.body.appendChild(otp);

  const cells = otp.shadowRoot.querySelectorAll('.otp-cell');
  assert.equal(cells.length, 6);
  assert.equal(cells[0].getAttribute('autocomplete'), 'one-time-code');
  assert.equal(cells[0].getAttribute('maxlength'), '6');
  assert.equal(cells[1].getAttribute('autocomplete'), 'off');

  let completed = null;
  otp.addEventListener('complete', (e) => {
    completed = e.detail.value;
  });

  // Simulate iOS Safari / Android Chrome SMS autofill inserting full 6-digit code via input event
  cells[0].value = '482910';
  cells[0].dispatchEvent(new Event('input', { bubbles: true }));

  assert.equal(otp.value.value, '482910');
  assert.equal(cells[0].value, '4');
  assert.equal(cells[5].value, '0');
  assert.equal(completed, '482910');
  otp.remove();
});

test('<el-bottom-nav-item> preserves connected <a> synchronously mid-click and includes horizontal safe-area fallbacks (#39)', () => {
  const ElBottomNav = customElements.get('el-bottom-nav');
  const navCss = ElBottomNav.styles.cssText;
  assert.match(navCss, /env\(safe-area-inset-right,\s*0px\)/);
  assert.match(navCss, /env\(safe-area-inset-bottom,\s*0px\)/);
  assert.match(navCss, /env\(safe-area-inset-left,\s*0px\)/);

  const nav = document.createElement('el-bottom-nav');
  nav.setAttribute('value', 'home');
  nav.innerHTML = `
    <el-bottom-nav-item value="home" href="/home" label="Home"></el-bottom-nav-item>
    <el-bottom-nav-item value="settings" href="/settings" label="Settings" badge="3"></el-bottom-nav-item>
  `;
  document.body.appendChild(nav);

  const items = nav.querySelectorAll('el-bottom-nav-item');
  const aBefore = items[1].shadowRoot.querySelector('a.nav-item');
  assert.ok(aBefore);

  let connectedDuringClickBubble = null;
  aBefore.addEventListener('click', (e) => e.preventDefault());
  items[1].addEventListener('click', () => {
    connectedDuringClickBubble = aBefore.isConnected;
  });

  aBefore.click();

  assert.equal(connectedDuringClickBubble, true);
  assert.equal(aBefore.isConnected, true);
  assert.equal(items[1].shadowRoot.querySelector('a.nav-item'), aBefore);
  assert.equal(aBefore.getAttribute('aria-current'), 'page');

  // Updating badge/disabled/label in place still preserves the exact <a> node
  items[1].setAttribute('badge', '12');
  items[1].setAttribute('disabled', '');
  assert.equal(items[1].shadowRoot.querySelector('a.nav-item'), aBefore);
  assert.equal(aBefore.getAttribute('aria-disabled'), 'true');
  assert.equal(items[1].shadowRoot.querySelector('.badge').textContent, '12');

  nav.remove();
});

test('<el-tabs> prevents mobile horizontal overflow and scrolls active tab into view on interaction (#40)', async () => {
  await import('../src/components/el-tabs.js');
  const ElTabs = customElements.get('el-tabs');
  const cssText = ElTabs.styles.cssText;
  assert.match(cssText, /max-width:\s*100%/);
  assert.match(cssText, /overflow-x:\s*auto/);
  assert.match(cssText, /overscroll-behavior-x:\s*contain/);
  assert.match(cssText, /flex-shrink:\s*0/);
  assert.match(cssText, /white-space:\s*nowrap/);
  assert.match(cssText, /min-height:\s*44px/);

  const tabs = document.createElement('el-tabs');
  tabs.setAttribute('variant', 'pill');
  tabs.setAttribute('value', 't1');
  tabs.innerHTML = `
    <el-tab label="Overview Tab" value="t1">1</el-tab>
    <el-tab label="Analytics Tab" value="t2">2</el-tab>
    <el-tab label="Billing Tab" value="t3">3</el-tab>
    <el-tab label="Members Tab" value="t4">4</el-tab>
    <el-tab label="Security Tab" value="t5">5</el-tab>
  `;
  document.body.appendChild(tabs);

  const btns = Array.from(tabs.shadowRoot.querySelectorAll('.tab-btn'));
  const scrollCalls = [];
  for (const btn of btns) {
    btn.scrollIntoView = (opts) => scrollCalls.push({ label: btn.textContent.trim(), opts });
  }

  // Initial mount must not call scrollIntoView unexpectedly
  assert.equal(scrollCalls.length, 0);

  btns[2].click();
  assert.equal(tabs.activeTab.value, 't3');
  assert.deepEqual(scrollCalls[0], { label: 'Billing Tab', opts: { block: 'nearest', inline: 'nearest' } });

  tabs.shadowRoot.querySelector('.tablist').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  assert.equal(tabs.activeTab.value, 't4');
  assert.deepEqual(scrollCalls[1], { label: 'Members Tab', opts: { block: 'nearest', inline: 'nearest' } });

  tabs.remove();
});

