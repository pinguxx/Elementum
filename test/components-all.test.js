import '../test-helpers/setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ElButton,
  ElBadge,
  ElInput,
  ElDropdown,
  ElCalendar,
  ElDatepicker,
  ElDialog,
  ElTabs,
  ElTab,
  ElSelect,
  ElThemeSwitch,
  ElToaster,
  toast
} from '../src/index.js';

test('<el-button> handles clicks, disabled states, and form submission/reset', () => {
  const form = document.createElement('form');
  let submitted = false;
  let reset = false;
  form.requestSubmit = () => { submitted = true; };
  form.reset = () => { reset = true; };

  const submitBtn = document.createElement('el-button');
  submitBtn.setAttribute('type', 'submit');
  form.appendChild(submitBtn);

  const resetBtn = document.createElement('el-button');
  resetBtn.setAttribute('type', 'reset');
  form.appendChild(resetBtn);

  document.body.appendChild(form);

  const innerSubmitBtn = submitBtn.shadowRoot.querySelector('button');
  innerSubmitBtn.click();
  assert.equal(submitted, true);

  const innerResetBtn = resetBtn.shadowRoot.querySelector('button');
  innerResetBtn.click();
  assert.equal(reset, true);

  // Disabled button via signal
  submitBtn.disabled.value = true;
  submitted = false;
  innerSubmitBtn.click();
  assert.equal(submitted, false);

  // Disabled button via HTML attribute
  const disabledBtn = document.createElement('el-button');
  disabledBtn.setAttribute('disabled', '');
  document.body.appendChild(disabledBtn);
  assert.equal(disabledBtn.disabled.value, true);
  assert.equal(disabledBtn.getAttribute('aria-disabled'), 'true');
  const innerDisabled = disabledBtn.shadowRoot.querySelector('button');
  assert.equal(innerDisabled.hasAttribute('disabled'), true);
  assert.equal(innerDisabled.getAttribute('aria-disabled'), 'true');

  // Dynamic remove and re-add disabled attribute
  disabledBtn.removeAttribute('disabled');
  assert.equal(disabledBtn.disabled.value, false);
  assert.equal(disabledBtn.hasAttribute('aria-disabled'), false);
  assert.equal(innerDisabled.hasAttribute('disabled'), false);

  disabledBtn.setAttribute('disabled', '');
  assert.equal(disabledBtn.disabled.value, true);
  assert.equal(disabledBtn.getAttribute('aria-disabled'), 'true');
  assert.equal(innerDisabled.hasAttribute('disabled'), true);
  document.body.removeChild(disabledBtn);

  document.body.removeChild(form);
});

test('<el-badge> renders variant and count', () => {
  const badge = document.createElement('el-badge');
  badge.setAttribute('variant', 'success');
  badge.setAttribute('count', '99+');
  document.body.appendChild(badge);

  assert.ok(badge.shadowRoot.innerHTML.includes('99+'));
  document.body.removeChild(badge);
});

test('<el-input> handles typing, change events, and formReset', () => {
  const inputEl = document.createElement('el-input');
  document.body.appendChild(inputEl);

  let inputVal = '';
  let changeVal = '';
  inputEl.addEventListener('input', (e) => { inputVal = e.detail.value; });
  inputEl.addEventListener('change', (e) => { changeVal = e.detail.value; });

  const nativeInput = inputEl.shadowRoot.querySelector('input');
  nativeInput.value = 'hello';
  nativeInput.dispatchEvent(new Event('input'));
  nativeInput.dispatchEvent(new Event('change'));

  assert.equal(inputVal, 'hello');
  assert.equal(changeVal, 'hello');
  assert.equal(inputEl.value.value, 'hello');

  inputEl.formReset();
  assert.equal(inputEl.value.value, '');

  document.body.removeChild(inputEl);
});

test('<el-dropdown> open, close, toggle, and light-dismiss', () => {
  const dd = document.createElement('el-dropdown');
  document.body.appendChild(dd);

  assert.equal(dd.isOpen.value, false);
  dd.open();
  assert.equal(dd.isOpen.value, true);

  dd.close();
  assert.equal(dd.isOpen.value, false);

  dd.toggle();
  assert.equal(dd.isOpen.value, true);

  // Escape key closes
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(dd.isOpen.value, false);

  document.body.removeChild(dd);
});

test('<el-calendar> navigates months and selects date', () => {
  const cal = document.createElement('el-calendar');
  cal.setAttribute('value', '2026-11-10');
  document.body.appendChild(cal);

  assert.equal(cal.value.value, '2026-11-10');

  const curMonth = cal.viewMonth.value;
  cal.nextMonth();
  assert.equal(cal.viewMonth.value, (curMonth + 1) % 12);
  cal.prevMonth();
  assert.equal(cal.viewMonth.value, curMonth);

  let selectedDate = '';
  cal.addEventListener('select', (e) => { selectedDate = e.detail.date; });

  const dayBtn = cal.shadowRoot.querySelector('.day');
  dayBtn?.click();
  assert.ok(selectedDate.length > 0);

  // Direct month and year jump via methods
  cal.setMonth(5); // June
  assert.equal(cal.viewMonth.value, 5);
  cal.setYear(2030);
  assert.equal(cal.viewYear.value, 2030);

  // Direct month and year jump via dropdown changes
  const monthSelect = cal.shadowRoot.querySelector('.month-select');
  if (monthSelect) {
    monthSelect.value = '2'; // March
    monthSelect.dispatchEvent(new Event('change'));
    assert.equal(cal.viewMonth.value, 2);
  }

  const yearSelect = cal.shadowRoot.querySelector('.year-select');
  if (yearSelect) {
    yearSelect.value = '2028';
    yearSelect.dispatchEvent(new Event('change'));
    assert.equal(cal.viewYear.value, 2028);
  }

  cal.setAttribute('min-year', '2020');
  cal.setAttribute('max-year', '2035');
  assert.equal(cal.minYear.value, 2020);
  assert.equal(cal.maxYear.value, 2035);

  document.body.removeChild(cal);
});

test('<el-datepicker> select date, today, and clear', () => {
  const dp = document.createElement('el-datepicker');
  document.body.appendChild(dp);

  const cal = dp.shadowRoot.querySelector('el-calendar');
  assert.ok(cal);

  let changedVal = '';
  dp.addEventListener('change', (e) => { changedVal = e.detail.value; });

  cal.emit('select', { date: '2026-12-25' });
  assert.equal(dp.value.value, '2026-12-25');
  assert.equal(changedVal, '2026-12-25');

  dp.formReset();
  assert.equal(dp.value.value, '');

  document.body.removeChild(dp);
});

test('<el-dialog> showModal, close, and cancel events', () => {
  const dlgEl = document.createElement('el-dialog');
  document.body.appendChild(dlgEl);

  const nativeDlg = dlgEl.shadowRoot.querySelector('dialog');
  nativeDlg.showModal = () => { nativeDlg.open = true; };
  nativeDlg.close = (val) => {
    nativeDlg.open = false;
    nativeDlg.returnValue = val || '';
    nativeDlg.dispatchEvent(new Event('close'));
  };

  let closeReturn = null;
  dlgEl.addEventListener('close', (e) => {
    closeReturn = e.detail.returnValue;
  });

  dlgEl.showModal();
  assert.equal(dlgEl.isOpen.value, true);

  dlgEl.close('confirm');
  assert.equal(dlgEl.isOpen.value, false);
  assert.equal(closeReturn, 'confirm');

  document.body.removeChild(dlgEl);
});

test('<el-tabs> scans tabs and switches active tab', () => {
  const tabs = document.createElement('el-tabs');
  tabs.setAttribute('value', 't2');
  tabs.innerHTML = `
    <el-tab label="Tab 1" value="t1">Content 1</el-tab>
    <el-tab label="Tab 2" value="t2">Content 2</el-tab>
  `;
  document.body.appendChild(tabs);

  assert.equal(tabs.tabs.value.length, 2);
  assert.equal(tabs.activeTab.value, 't2');

  let changed = '';
  tabs.addEventListener('tabchange', (e) => { changed = e.detail.value; });

  tabs.selectTab('t1');
  assert.equal(tabs.activeTab.value, 't1');
  assert.equal(changed, 't1');

  document.body.removeChild(tabs);
});

test('<el-select> scans options and handles change', () => {
  const select = document.createElement('el-select');
  select.setAttribute('value', 'opt2');
  select.innerHTML = `
    <option value="opt1">Option 1</option>
    <option value="opt2">Option 2</option>
  `;
  document.body.appendChild(select);

  assert.equal(select.options.value.length, 2);
  assert.equal(select.value.value, 'opt2');

  const nativeSel = select.shadowRoot.querySelector('select');
  nativeSel.value = 'opt1';
  nativeSel.dispatchEvent(new Event('change'));

  assert.equal(select.value.value, 'opt1');

  select.formReset();
  assert.equal(select.value.value, 'opt2');

  document.body.removeChild(select);
});

test('<el-theme-switch> toggles theme and persists in localStorage', () => {
  const sw = document.createElement('el-theme-switch');
  document.body.appendChild(sw);

  sw.setTheme('light');
  assert.equal(sw.theme.value, 'light');
  assert.equal(localStorage.getItem('elementum-theme'), 'light');

  sw.toggle();
  assert.equal(sw.theme.value, 'dark');
  assert.equal(localStorage.getItem('elementum-theme'), 'dark');

  document.body.removeChild(sw);
});

test('<el-toaster> renders toasts and handles dismissal', () => {
  const toaster = document.createElement('el-toaster');
  document.body.appendChild(toaster);

  const id = toast.info('Toast Alert');
  assert.ok(toast.toasts.value.some(t => t.id === id));

  toast.dismiss(id);
  assert.ok(!toast.toasts.value.some(t => t.id === id));

  document.body.removeChild(toaster);
});

test('Components support label attribute as fallback when no slotted children provided', () => {
  // 1. el-button with label attribute
  const btn = document.createElement('el-button');
  btn.setAttribute('label', 'Save Record');
  document.body.appendChild(btn);
  assert.equal(btn.label.value, 'Save Record');
  assert.ok(btn.shadowRoot.textContent.includes('Save Record'));

  btn.setAttribute('label', 'Updated Label');
  assert.equal(btn.label.value, 'Updated Label');
  assert.ok(btn.shadowRoot.textContent.includes('Updated Label'));

  // 2. el-toggle with label attribute
  const toggle = document.createElement('el-toggle');
  toggle.setAttribute('label', 'Mute Mic');
  document.body.appendChild(toggle);
  assert.equal(toggle.label.value, 'Mute Mic');
  assert.ok(toggle.shadowRoot.textContent.includes('Mute Mic'));

  // 3. el-switch with label attribute
  const sw = document.createElement('el-switch');
  sw.setAttribute('label', 'Auto Refresh');
  document.body.appendChild(sw);
  assert.equal(sw.label.value, 'Auto Refresh');
  assert.ok(sw.shadowRoot.textContent.includes('Auto Refresh'));

  // 4. el-chip with label attribute
  const chip = document.createElement('el-chip');
  chip.setAttribute('label', 'Node.js');
  document.body.appendChild(chip);
  assert.equal(chip.label.value, 'Node.js');
  assert.ok(chip.shadowRoot.textContent.includes('Node.js'));

  // 5. el-badge with label attribute
  const badge = document.createElement('el-badge');
  badge.setAttribute('label', 'Active');
  document.body.appendChild(badge);
  assert.equal(badge.label.value, 'Active');
  assert.ok(badge.shadowRoot.textContent.includes('Active'));

  // 6. el-alert with label attribute
  const alert = document.createElement('el-alert');
  alert.setAttribute('label', 'System operational');
  document.body.appendChild(alert);
  assert.equal(alert.label.value, 'System operational');
  assert.ok(alert.shadowRoot.textContent.includes('System operational'));

  // 7. el-checkbox with label attribute
  const cb = document.createElement('el-checkbox');
  cb.setAttribute('label', 'I agree to the terms');
  document.body.appendChild(cb);
  assert.equal(cb.label.value, 'I agree to the terms');
  assert.ok(cb.shadowRoot.textContent.includes('I agree to the terms'));

  document.body.removeChild(btn);
  document.body.removeChild(toggle);
  document.body.removeChild(sw);
  document.body.removeChild(chip);
  document.body.removeChild(badge);
  document.body.removeChild(alert);
  document.body.removeChild(cb);
});

test('<el-select> supports options attribute, placeholders, and dynamic option mutations', async () => {
  // 1. options attribute via JSON string
  const selJson = document.createElement('el-select');
  selJson.setAttribute('options', JSON.stringify([
    { label: 'US East', value: 'us-east' },
    { label: 'US West', value: 'us-west' }
  ]));
  document.body.appendChild(selJson);
  assert.equal(selJson.options.value.length, 2);
  assert.equal(selJson.value.value, 'us-east');

  // Change attribute dynamically
  selJson.setAttribute('options', JSON.stringify(['Option A', 'Option B', 'Option C']));
  assert.equal(selJson.options.value.length, 3);
  assert.equal(selJson.options.value[0].value, 'Option A');
  document.body.removeChild(selJson);

  // 2. options attribute via comma-separated string
  const selCsv = document.createElement('el-select');
  selCsv.setAttribute('options', 'Alpha, Beta, Gamma');
  document.body.appendChild(selCsv);
  assert.equal(selCsv.options.value.length, 3);
  assert.equal(selCsv.options.value[1].label, 'Beta');
  document.body.removeChild(selCsv);

  // 3. placeholder and required validation
  const selReq = document.createElement('el-select');
  selReq.setAttribute('placeholder', 'Choose region...');
  selReq.setAttribute('required', '');
  document.body.appendChild(selReq);
  assert.equal(selReq.validate(), false);
  assert.equal(selReq.getAttribute('aria-invalid'), 'true');

  selReq.setAttribute('options', 'North, South');
  selReq.value.value = 'North';
  assert.equal(selReq.validate(), true);
  assert.equal(selReq.hasAttribute('aria-invalid'), false);
  document.body.removeChild(selReq);

  // 4. MutationObserver for dynamic option elements
  const selDom = document.createElement('el-select');
  document.body.appendChild(selDom);
  assert.equal(selDom.options.value.length, 0);

  const opt1 = document.createElement('option');
  opt1.value = 'v1';
  opt1.textContent = 'Val 1';
  selDom.appendChild(opt1);

  // Wait a microtask / tick for MutationObserver
  await new Promise(r => setTimeout(r, 20));
  assert.equal(selDom.options.value.length, 1);
  assert.equal(selDom.options.value[0].value, 'v1');
  assert.equal(selDom.value.value, 'v1');

  document.body.removeChild(selDom);
});

test('<el-radio> supports label attribute as fallback', () => {
  const radio = document.createElement('el-radio');
  radio.setAttribute('value', 'opt1');
  radio.setAttribute('label', 'Developer License');
  document.body.appendChild(radio);
  assert.equal(radio.label.value, 'Developer License');
  assert.ok(radio.shadowRoot.textContent.includes('Developer License'));
  document.body.removeChild(radio);
});

test('<el-badge> supports all semantic variants and size attributes', () => {
  const badge = document.createElement('el-badge');
  badge.setAttribute('variant', 'primary');
  badge.setAttribute('size', 'lg');
  badge.setAttribute('count', '42');
  document.body.appendChild(badge);
  assert.equal(badge.variant.value, 'primary');
  assert.equal(badge.size.value, 'lg');
  assert.ok(badge.shadowRoot.textContent.includes('42'));
  badge.setAttribute('variant', 'warning');
  assert.equal(badge.variant.value, 'warning');
  document.body.removeChild(badge);
});

test('<el-table> parses slotted native table into reactive columns and data', () => {
  const table = document.createElement('el-table');
  table.innerHTML = `
    <table>
      <thead>
        <tr><th data-key="name">User</th><th data-key="role">Permission</th></tr>
      </thead>
      <tbody>
        <tr><td>Alice</td><td>Admin</td></tr>
        <tr><td>Bob</td><td>Viewer</td></tr>
      </tbody>
    </table>
  `;
  document.body.appendChild(table);
  assert.equal(table.tableColumns.length, 2);
  assert.equal(table.tableData.length, 2);
  assert.equal(table.tableData[0].name, 'Alice');
  assert.equal(table.tableData[1].role, 'Viewer');
  document.body.removeChild(table);
});

test('<el-chart> accepts {x, y} coordinate data objects as well as {label, value}', () => {
  const chart = document.createElement('el-chart');
  chart.setAttribute('data', JSON.stringify([
    { x: '10:00', y: 150 },
    { x: '11:00', y: 350 }
  ]));
  document.body.appendChild(chart);
  const textElements = Array.from(chart.shadowRoot.querySelectorAll('text.axis-label'));
  const texts = textElements.map(t => t.textContent.trim());
  assert.ok(texts.includes('10:00'));
  assert.ok(texts.includes('11:00'));
  document.body.removeChild(chart);
});

test('<el-radio-group> and <el-radio-card-group> safely sync un-upgraded or dynamic children without throwing', () => {
  const container = document.createElement('div');
  container.innerHTML = `
    <el-radio-group value="plan-b">
      <el-radio value="plan-a">Plan A</el-radio>
      <el-radio value="plan-b">Plan B</el-radio>
    </el-radio-group>
    <el-radio-card-group value="card-b">
      <el-radio-card value="card-a">Card A</el-radio-card>
      <el-radio-card value="card-b">Card B</el-radio-card>
    </el-radio-card-group>
  `;
  document.body.appendChild(container);

  const group = container.querySelector('el-radio-group');
  const cardGroup = container.querySelector('el-radio-card-group');

  // Trigger attribute changes
  group.setAttribute('value', 'plan-a');
  assert.equal(group.value.value, 'plan-a');

  cardGroup.setAttribute('value', 'card-a');
  assert.equal(cardGroup.value.value, 'card-a');

  document.body.removeChild(container);
});

test('<el-datepicker> supports direct typed date entry (ISO, MM/DD/YYYY) and rejects invalid dates', () => {
  const dp = document.createElement('el-datepicker');
  dp.setAttribute('value', '2026-12-01');
  document.body.appendChild(dp);

  const inputEl = dp.shadowRoot.querySelector('el-input');
  assert.equal(inputEl.hasAttribute('readonly'), false);

  const changes = [];
  dp.addEventListener('change', (e) => changes.push(e.detail.value));

  // Valid ISO typed date via change
  inputEl.dispatchEvent(new CustomEvent('change', { detail: { value: '2026-12-15' }, bubbles: true }));
  assert.equal(dp.value.value, '2026-12-15');
  assert.deepEqual(changes, ['2026-12-15']);

  // Valid US date via Enter keydown
  inputEl.value.value = '1/5/2027';
  inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(dp.value.value, '2027-01-05');

  // Invalid calendar date (Feb 31) restores last valid value without emitting
  inputEl.dispatchEvent(new CustomEvent('change', { detail: { value: '2026-02-31' }, bubbles: true }));
  assert.equal(dp.value.value, '2027-01-05');
  assert.equal(inputEl.value.value, '2027-01-05');

  // Empty string clears date
  inputEl.dispatchEvent(new CustomEvent('change', { detail: { value: '' }, bubbles: true }));
  assert.equal(dp.value.value, '');

  document.body.removeChild(dp);
});

test('IME composition guard prevents premature Enter selection/submission across text controls', () => {
  const mkImeEnter = (useKeyCode = false) => {
    const ev = new KeyboardEvent('keydown', { key: 'Enter', isComposing: !useKeyCode, bubbles: true });
    if (useKeyCode) Object.defineProperty(ev, 'keyCode', { value: 229 });
    return ev;
  };

  // 1. el-autocomplete
  const ac = document.createElement('el-autocomplete');
  document.body.appendChild(ac);
  ac.suggestions.value = ['Alpha', 'Beta'];
  ac.isOpen.value = true;
  ac.activeIndex.value = 0;
  let acSelected = 0;
  ac.addEventListener('select', () => acSelected++);
  const acInput = ac.shadowRoot.querySelector('input');
  acInput.dispatchEvent(mkImeEnter(false));
  acInput.dispatchEvent(mkImeEnter(true));
  assert.equal(acSelected, 0);
  ac.remove();

  // 2. el-command
  const cmd = document.createElement('el-command');
  cmd.setAttribute('inline', '');
  cmd.innerHTML = '<el-command-item value="deploy">Deploy</el-command-item>';
  document.body.appendChild(cmd);
  let cmdSelected = 0;
  cmd.addEventListener('select', () => cmdSelected++);
  cmd.dispatchEvent(mkImeEnter(false));
  cmd.dispatchEvent(mkImeEnter(true));
  assert.equal(cmdSelected, 0);
  cmd.remove();

  // 3. el-datepicker
  const dp = document.createElement('el-datepicker');
  dp.setAttribute('value', '2026-12-01');
  document.body.appendChild(dp);
  const dpInput = dp.shadowRoot.querySelector('el-input');
  dpInput.value.value = '2027-01-05';
  dpInput.dispatchEvent(mkImeEnter(false));
  dpInput.dispatchEvent(mkImeEnter(true));
  assert.equal(dp.value.value, '2026-12-01');
  dp.remove();

  // 4. el-prompt-input
  const pi = document.createElement('el-prompt-input');
  document.body.appendChild(pi);
  pi.value.value = 'Hello IME';
  let piSubmitted = 0;
  pi.addEventListener('submit', () => piSubmitted++);
  const ta = pi.shadowRoot.querySelector('textarea');
  ta.dispatchEvent(mkImeEnter(false));
  ta.dispatchEvent(mkImeEnter(true));
  assert.equal(piSubmitted, 0);
  pi.remove();
});

test('<el-table> supports opt-in virtualization (10k rows), loading skeleton, aria-sort, and live announcements', () => {
  const table = document.createElement('el-table');
  table.setAttribute('virtual', '');
  table.setAttribute('row-height', '40');
  document.body.appendChild(table);

  table.columns = [
    { key: 'id', label: 'ID', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'note', label: 'Note', sortable: false },
  ];
  table.data = Array.from({ length: 10000 }, (_, i) => ({
    id: i + 1,
    name: `Row ${i + 1}`,
    note: i % 2 === 0 ? 'Even' : 'Odd',
  }));

  const tbl = table.shadowRoot.querySelector('table');
  assert.equal(tbl.getAttribute('aria-rowcount'), '10001');
  assert.equal(tbl.getAttribute('aria-busy'), 'false');

  const dataRows = table.shadowRoot.querySelectorAll('tbody tr:not(.virtual-spacer)');
  assert.ok(dataRows.length > 0 && dataRows.length < 40, `expected windowed DOM rows (<40), got ${dataRows.length}`);
  assert.equal(dataRows[0].getAttribute('aria-rowindex'), '2');

  // Scrolling updates the rendered window
  const scroller = table.shadowRoot.querySelector('.table-scroll');
  scroller.scrollTop = 4000;
  scroller.dispatchEvent(new Event('scroll'));
  const scrolledRows = table.shadowRoot.querySelectorAll('tbody tr:not(.virtual-spacer)');
  assert.ok(Number(scrolledRows[0].getAttribute('aria-rowindex')) > 50);

  // Scroll back to 0 resets window to top
  scroller.scrollTop = 0;
  scroller.dispatchEvent(new Event('scroll'));
  const topRows = table.shadowRoot.querySelectorAll('tbody tr:not(.virtual-spacer)');
  assert.equal(topRows[0].getAttribute('aria-rowindex'), '2');

  // aria-sort cycling + live announcement
  const headers = table.shadowRoot.querySelectorAll('thead th');
  assert.equal(headers[0].getAttribute('aria-sort'), 'none');
  assert.equal(headers[2].getAttribute('aria-sort'), null);
  const live = table.shadowRoot.querySelector('[aria-live="polite"]');

  table.sortBy('id');
  assert.equal(headers[0].getAttribute('aria-sort'), 'ascending');
  assert.match(live.textContent, /Sorted by ID ascending/);

  table.sortBy('id');
  assert.equal(headers[0].getAttribute('aria-sort'), 'descending');
  assert.match(live.textContent, /Sorted by ID descending/);

  table.sortBy('id');
  assert.equal(headers[0].getAttribute('aria-sort'), 'none');
  assert.match(live.textContent, /Sort cleared/);

  // Filter announces count
  table.setAttribute('filter', 'Row 9999');
  assert.match(live.textContent, /1 matching row/);

  // Loading state renders 5 skeleton rows and sets aria-busy="true"
  table.setAttribute('loading', '');
  assert.equal(tbl.getAttribute('aria-busy'), 'true');
  assert.equal(table.shadowRoot.querySelectorAll('tbody tr.skeleton-row').length, 5);

  table.removeAttribute('loading');
  assert.equal(tbl.getAttribute('aria-busy'), 'false');

  table.remove();
});

test('<el-calendar> and <el-datepicker> enforce min/max clamping, range validity, and ArrowDown focus', () => {
  // 1. el-calendar disables out-of-range days and blocks selection
  const cal = document.createElement('el-calendar');
  cal.setAttribute('value', '2026-12-15');
  cal.setAttribute('min', '2026-12-10');
  cal.setAttribute('max', '2026-12-20');
  document.body.appendChild(cal);

  const day9 = cal.shadowRoot.querySelector('.day[data-date="2026-12-09"]');
  const day10 = cal.shadowRoot.querySelector('.day[data-date="2026-12-10"]');
  const day21 = cal.shadowRoot.querySelector('.day[data-date="2026-12-21"]');
  assert.equal(day9.disabled, true);
  assert.equal(day9.getAttribute('aria-disabled'), 'true');
  assert.equal(day10.disabled, false);
  assert.equal(day21.disabled, true);

  let selectedCount = 0;
  cal.addEventListener('select', () => selectedCount++);
  day9.click();
  day21.click();
  assert.equal(selectedCount, 0);
  assert.equal(cal.value.value, '2026-12-15');

  // Keyboard navigation skips disabled days (ArrowLeft from Dec 10 stays on enabled day)
  day10.focus();
  cal.shadowRoot.querySelector('.grid').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  assert.equal(cal.shadowRoot.activeElement.getAttribute('data-date'), '2026-12-10');

  assert.equal(cal.focusActiveDay(), true);
  assert.equal(cal.shadowRoot.activeElement.getAttribute('data-date'), '2026-12-15');
  cal.remove();

  // 2. el-datepicker rangeUnderflow / rangeOverflow validity & ArrowDown opens dropdown + focuses calendar
  const dp = document.createElement('el-datepicker');
  dp.setAttribute('value', '2026-12-15');
  dp.setAttribute('min', '2026-12-10');
  dp.setAttribute('max', '2026-12-20');
  document.body.appendChild(dp);

  assert.equal(dp.validate(), true);
  assert.equal(dp.getAttribute('aria-invalid'), null);

  const inputEl = dp.shadowRoot.querySelector('el-input');
  const emitted = [];
  dp.addEventListener('change', (e) => emitted.push(e.detail.value));

  // Typing date before min sets rangeUnderflow & aria-invalid without emitting valid change
  inputEl.dispatchEvent(new CustomEvent('change', { detail: { value: '2026-12-05' }, bubbles: true }));
  assert.equal(dp.getAttribute('aria-invalid'), 'true');
  assert.equal(dp.checkValidity(), false);
  assert.match(dp.validationMessage, /on or after 2026-12-10/);
  assert.deepEqual(emitted, []);

  // Typing date after max sets rangeOverflow
  inputEl.dispatchEvent(new CustomEvent('change', { detail: { value: '2026-12-25' }, bubbles: true }));
  assert.equal(dp.getAttribute('aria-invalid'), 'true');
  assert.equal(dp.checkValidity(), false);
  assert.match(dp.validationMessage, /on or before 2026-12-20/);

  // Typing valid in-range date clears invalidity and emits change
  inputEl.dispatchEvent(new CustomEvent('change', { detail: { value: '2026-12-18' }, bubbles: true }));
  assert.equal(dp.getAttribute('aria-invalid'), null);
  assert.equal(dp.validate(), true);
  assert.deepEqual(emitted, ['2026-12-18']);

  // ArrowDown opens dropdown and moves focus to active day in inner calendar
  inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  const dd = dp.shadowRoot.querySelector('el-dropdown');
  assert.equal(dd.isOpen.value, true);

  dp.remove();
});

test('<el-dropdown> roving focus & typeahead and <el-select> type-to-select + aria-activedescendant', () => {
  // 1. el-dropdown roving focus (ArrowDown/Up/Home/End + first-letter typeahead + Escape restore)
  const dd = document.createElement('el-dropdown');
  dd.innerHTML = `
    <button slot="trigger" id="dd-trig">Actions</button>
    <button role="menuitem" id="mi-1">Archive</button>
    <button role="menuitem" id="mi-2">Duplicate</button>
    <button role="menuitem" id="mi-3">Share</button>
  `;
  document.body.appendChild(dd);
  const trig = dd.querySelector('#dd-trig');
  const mi1 = dd.querySelector('#mi-1');
  const mi2 = dd.querySelector('#mi-2');
  const mi3 = dd.querySelector('#mi-3');

  // ArrowDown on trigger opens dropdown and focuses first menu item
  trig.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.equal(dd.isOpen.value, true);
  assert.equal(document.activeElement, mi1);

  // ArrowDown moves to second item, End jumps to last, Home jumps to first
  mi1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.equal(document.activeElement, mi2);
  mi2.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  assert.equal(document.activeElement, mi3);
  mi3.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  assert.equal(document.activeElement, mi1);

  // First-letter typeahead jumps to Share
  mi1.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));
  assert.equal(document.activeElement, mi3);

  // Escape closes dropdown and restores focus to trigger
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(dd.isOpen.value, false);
  assert.equal(document.activeElement, trig);
  dd.remove();

  // 2. el-select multi-char typeahead + aria-activedescendant + live announcement
  const sel = document.createElement('el-select');
  sel.setAttribute('options', JSON.stringify([
    { label: 'Brazil', value: 'br' },
    { label: 'Cameroon', value: 'cm' },
    { label: 'Canada', value: 'ca' },
  ]));
  document.body.appendChild(sel);

  const nativeSelect = sel.shadowRoot.querySelector('select');
  const live = sel.shadowRoot.querySelector('[aria-live="polite"]');
  const changes = [];
  sel.addEventListener('change', (e) => changes.push(e.detail.value));

  assert.equal(nativeSelect.getAttribute('aria-activedescendant'), 'opt-0');

  // Typing "can" jumps from Brazil -> Cameroon -> Canada
  nativeSelect.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }));
  assert.equal(sel.value.value, 'cm');
  nativeSelect.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  nativeSelect.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true }));
  assert.equal(sel.value.value, 'ca');
  assert.equal(nativeSelect.getAttribute('aria-activedescendant'), 'opt-2');
  assert.equal(live.textContent, 'Canada');
  assert.deepEqual(changes, ['cm', 'ca']);

  sel.remove();
});

test('Shared ref-counted scroll lock keeps body locked across nested <el-dialog> + <el-drawer>', async () => {
  const { getScrollLockCount } = await import('../src/behaviors/index.js');
  document.body.style.overflow = 'auto';

  const dlg = document.createElement('el-dialog');
  const drawer = document.createElement('el-drawer');
  document.body.appendChild(dlg);
  document.body.appendChild(drawer);

  // Polyfill showModal/close if happy-dom dialog lacks them
  const nativeDlg = dlg.shadowRoot.querySelector('dialog');
  if (nativeDlg && typeof nativeDlg.showModal !== 'function') {
    nativeDlg.showModal = () => { nativeDlg.open = true; };
    nativeDlg.close = () => { nativeDlg.open = false; };
  }

  dlg.showModal();
  assert.equal(document.body.style.overflow, 'hidden');
  assert.equal(getScrollLockCount(), 1);

  drawer.show();
  assert.equal(document.body.style.overflow, 'hidden');
  assert.equal(getScrollLockCount(), 2);

  // Closing inner drawer must NOT unlock body scroll while outer dialog is still open
  drawer.close();
  assert.equal(getScrollLockCount(), 1);
  assert.equal(document.body.style.overflow, 'hidden');

  // Closing outer dialog restores previous body overflow ('auto')
  dlg.close();
  assert.equal(getScrollLockCount(), 0);
  assert.equal(document.body.style.overflow, 'auto');

  drawer.remove();
  dlg.remove();
  document.body.style.overflow = '';
});

test('<el-command> supports nested sub-page stack (pushPage, popPage, Backspace on empty query)', () => {
  const cmd = document.createElement('el-command');
  cmd.setAttribute('inline', '');
  cmd.innerHTML = `
    <el-command-item value="theme">Theme Settings</el-command-item>
    <el-command-item value="dark" data-page="theme">Dark Mode</el-command-item>
    <el-command-item value="light" data-page="theme">Light Mode</el-command-item>
  `;
  document.body.appendChild(cmd);

  const pageEvents = [];
  cmd.addEventListener('pagechange', (e) => pageEvents.push(e.detail.page));

  cmd.pushPage('theme');
  assert.equal(cmd.currentPage, 'theme');
  assert.equal(cmd.querySelector('[value="theme"]').style.display, 'none');
  assert.equal(cmd.querySelector('[value="dark"]').style.display, 'flex');
  assert.ok(cmd.shadowRoot.querySelector('.page-crumb'));

  // Backspace on empty query pops back to root page
  cmd.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
  assert.equal(cmd.currentPage, '');
  assert.equal(cmd.querySelector('[value="theme"]').style.display, 'flex');
  assert.equal(cmd.querySelector('[value="dark"]').style.display, 'none');
  assert.deepEqual(pageEvents, ['theme', '']);

  cmd.remove();
});

test('<el-tree-view> supports first-letter typeahead and async lazy-load expansion', () => {
  const tree = document.createElement('el-tree-view');
  tree.innerHTML = `
    <el-tree-item id="t-alpha" label="Alpha"></el-tree-item>
    <el-tree-item id="t-beta" label="Beta" lazy></el-tree-item>
    <el-tree-item id="t-gamma" label="Gamma"></el-tree-item>
  `;
  document.body.appendChild(tree);

  const alpha = tree.querySelector('#t-alpha');
  const beta = tree.querySelector('#t-beta');
  const gamma = tree.querySelector('#t-gamma');

  // First-letter typeahead from Alpha with 'g' focuses Gamma
  const alphaRow = alpha.shadowRoot.querySelector('.item-row');
  alphaRow.focus();
  alphaRow.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }));
  assert.equal(gamma.shadowRoot.activeElement, gamma.shadowRoot.querySelector('.item-row'));

  // Lazy-load expansion sets loading + aria-busy and emits lazyload with done()
  let lazyDetail = null;
  beta.addEventListener('lazyload', (e) => { lazyDetail = e.detail; });
  beta.toggle();
  assert.equal(beta.loading.value, true);
  assert.equal(beta.getAttribute('aria-busy'), 'true');
  assert.ok(lazyDetail && typeof lazyDetail.done === 'function');

  const child = document.createElement('el-tree-item');
  child.setAttribute('label', 'Loaded Child');
  beta.appendChild(child);
  lazyDetail.done();

  assert.equal(beta.loading.value, false);
  assert.equal(beta.lazy.value, false);
  assert.equal(beta.getAttribute('aria-busy'), null);
  assert.equal(beta.hasChildren.value, true);

  tree.remove();
});

test('<el-slider> renders min, current value, and max by default with unit and hide-value/hide-bounds support', () => {
  const slider = document.createElement('el-slider');
  slider.setAttribute('min', '0');
  slider.setAttribute('max', '100');
  slider.setAttribute('value', '25');
  slider.setAttribute('unit', '%');
  document.body.appendChild(slider);

  assert.equal(slider.shadowRoot.querySelector('.bound-min').textContent, '0%');
  assert.equal(slider.shadowRoot.querySelector('.value-readout').textContent, '25%');
  assert.equal(slider.shadowRoot.querySelector('.thumb-tooltip').textContent, '25%');
  assert.equal(slider.shadowRoot.querySelector('.bound-max').textContent, '100%');

  slider.setAttribute('value', '75');
  assert.equal(slider.shadowRoot.querySelector('.value-readout').textContent, '75%');
  assert.equal(slider.shadowRoot.querySelector('.thumb-tooltip').textContent, '75%');

  slider.setAttribute('hide-value', '');
  assert.equal(slider.shadowRoot.querySelector('.value-readout').textContent, '');
  assert.equal(slider.shadowRoot.querySelector('.thumb-tooltip'), null);
  assert.equal(slider.shadowRoot.querySelector('.bound-min').textContent, '0%');

  slider.setAttribute('hide-bounds', '');
  assert.equal(slider.shadowRoot.querySelector('.slider-meta'), null);

  slider.remove();
});

test('<el-table> exposes keyboard-focusable .table-scroll region and native <button> inside sortable <th> (#41)', () => {
  const ElTable = customElements.get('el-table');
  const cssText = ElTable.styles.cssText;
  assert.match(cssText, /\.table-scroll\s*\{[^}]*overflow-x:\s*auto/);
  assert.doesNotMatch(cssText, /:host\s*\{[^}]*overflow-x:\s*auto/);

  const table = document.createElement('el-table');
  table.setAttribute('aria-label', 'Quarterly Metrics');
  table.columns = [
    { key: 'metric', label: 'Metric', sortable: true },
    { key: 'notes', label: 'Notes', sortable: false },
  ];
  table.data = [
    { metric: 'Revenue', notes: 'Q4 actual' },
    { metric: 'Costs', notes: 'Q4 forecast' },
  ];
  document.body.appendChild(table);

  const scroller = table.shadowRoot.querySelector('.table-scroll');
  assert.ok(scroller);
  assert.equal(scroller.getAttribute('tabindex'), '0');
  assert.equal(scroller.getAttribute('role'), 'region');
  assert.equal(scroller.getAttribute('aria-label'), 'Quarterly Metrics');

  const headers = table.shadowRoot.querySelectorAll('thead th');
  assert.equal(headers.length, 2);
  assert.equal(headers[0].getAttribute('aria-sort'), 'none');
  const sortBtn = headers[0].querySelector('button.sort-btn[type="button"]');
  assert.ok(sortBtn);
  assert.equal(headers[1].querySelector('button'), null);

  sortBtn.click();
  assert.equal(headers[0].getAttribute('aria-sort'), 'ascending');
  sortBtn.click();
  assert.equal(headers[0].getAttribute('aria-sort'), 'descending');
  sortBtn.click();
  assert.equal(headers[0].getAttribute('aria-sort'), 'none');

  table.remove();
});






