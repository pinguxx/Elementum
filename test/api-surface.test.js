import test from 'node:test';
import assert from 'node:assert/strict';
import '../test-helpers/setup.js';
import '../src/index.js';

test('FACE consistency: formResetCallback resets value and checked signals cleanly', () => {
  const input = document.createElement('el-input');
  input.setAttribute('value', 'initial');
  document.body.appendChild(input);
  input.value.value = 'mutated';
  assert.equal(input.value.value, 'mutated');
  input.formResetCallback();
  assert.equal(input.value.value, 'initial');
  input.remove();

  const sw = document.createElement('el-switch');
  sw.setAttribute('checked', '');
  document.body.appendChild(sw);
  sw.checked.value = false;
  sw.formResetCallback();
  assert.equal(sw.checked.value, true);
  sw.remove();

  const cb = document.createElement('el-checkbox');
  document.body.appendChild(cb);
  cb.checked.value = true;
  cb.formResetCallback();
  assert.equal(cb.checked.value, false);
  cb.remove();
});

test('FACE consistency: formDisabledCallback toggles disabled signal across FACE inputs', () => {
  for (const tag of ['el-input', 'el-textarea', 'el-select', 'el-checkbox', 'el-switch', 'el-slider']) {
    const el = document.createElement(tag);
    document.body.appendChild(el);
    el.formDisabledCallback(true);
    assert.equal(el.disabled.value, true, `${tag} should become disabled on formDisabledCallback(true)`);
    el.formDisabledCallback(false);
    assert.equal(el.disabled.value, false, `${tag} should re-enable on formDisabledCallback(false)`);
    el.remove();
  }
});

test('AI disclosure consistency: el-sources accepts open attribute alongside expanded', () => {
  const el = document.createElement('el-sources');
  el.setAttribute('open', '');
  document.body.appendChild(el);
  assert.equal(el.expanded.value, true);
  el.toggleExpanded();
  assert.equal(el.expanded.value, false);
  assert.equal(el.hasAttribute('open'), false);
  assert.equal(el.hasAttribute('expanded'), false);
  el.toggleExpanded();
  assert.equal(el.expanded.value, true);
  assert.equal(el.hasAttribute('open'), true);
  assert.equal(el.hasAttribute('expanded'), true);
  el.remove();
});

test('Form ownership: el.form returns enclosing native <form> or <el-form>', () => {
  const nativeForm = document.createElement('form');
  const input1 = document.createElement('el-input');
  nativeForm.appendChild(input1);
  document.body.appendChild(nativeForm);
  assert.equal(input1.form, nativeForm);
  nativeForm.remove();

  const elForm = document.createElement('el-form');
  const input2 = document.createElement('el-input');
  elForm.appendChild(input2);
  document.body.appendChild(elForm);
  assert.equal(input2.form, elForm);
  elForm.remove();
});

test('ElForm parity: form, elements, toFormData, getFormData, checkValidity, requestSubmit, reset', () => {
  const elForm = document.createElement('el-form');
  elForm.innerHTML = `
    <input name="nativeName" value="Ada" />
    <input type="checkbox" name="nativeUnchecked" value="yes" />
    <input type="checkbox" name="nativeChecked" value="yes" checked />
    <el-input name="elEmail" value="ada@example.com"></el-input>
    <el-checkbox name="elTerms" value="accepted" checked></el-checkbox>
    <el-switch name="elAlerts"></el-switch>
    <el-input name="disabledField" value="skip" disabled></el-input>
  `;
  document.body.appendChild(elForm);

  // Internal <form> accessible via .form
  assert.equal(elForm.form?.tagName, 'FORM');

  // .elements includes both native inputs and Elementum FACE controls
  const tags = elForm.elements.map((e) => e.tagName.toLowerCase());
  assert.ok(tags.includes('input'));
  assert.ok(tags.includes('el-input'));
  assert.ok(tags.includes('el-checkbox'));
  assert.ok(tags.includes('el-switch'));

  // getFormData() and toFormData() omit unchecked checkboxes/switches and disabled controls
  const obj = elForm.getFormData();
  assert.equal(obj.nativeName, 'Ada');
  assert.equal(obj.nativeUnchecked, undefined);
  assert.equal(obj.nativeChecked, 'yes');
  assert.equal(obj.elEmail, 'ada@example.com');
  assert.equal(obj.elTerms, 'accepted');
  assert.equal(obj.elAlerts, undefined);
  assert.equal(obj.disabledField, undefined);

  const fd = elForm.toFormData();
  assert.ok(fd instanceof FormData);
  assert.equal(fd.get('nativeName'), 'Ada');
  assert.equal(fd.get('elEmail'), 'ada@example.com');
  assert.equal(fd.get('elTerms'), 'accepted');
  assert.equal(fd.get('elAlerts'), null);
  assert.equal(fd.get('disabledField'), null);

  // checkValidity() & requestSubmit()
  assert.equal(elForm.checkValidity(), true);
  let submitted = null;
  elForm.addEventListener('form-submit', (e) => {
    submitted = e.detail.data;
  });
  elForm.requestSubmit();
  assert.equal(submitted?.elEmail, 'ada@example.com');

  // reset() restores both native and Elementum controls
  elForm.querySelector('el-input[name="elEmail"]').value.value = 'changed@example.com';
  elForm.reset();
  assert.equal(elForm.querySelector('el-input[name="elEmail"]').value.value, 'ada@example.com');

  elForm.remove();
});

test('ElTable filter: filters rows, highlights matched substrings with <mark part="highlight">, supports highlight-only and empty state', () => {
  const table = document.createElement('el-table');
  table.columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
  ];
  table.data = [
    { name: 'Ada Lovelace', role: 'Architect' },
    { name: 'Grace Hopper', role: 'Compiler Engineer' },
    { name: 'Alan Turing', role: 'Mathematician' },
  ];
  document.body.appendChild(table);

  assert.equal(table.shadowRoot.querySelectorAll('tbody tr').length, 3);

  // Filter rows and highlight matches
  table.setAttribute('filter', 'ada');
  const filteredRows = table.shadowRoot.querySelectorAll('tbody tr');
  assert.equal(filteredRows.length, 1);
  const marks = table.shadowRoot.querySelectorAll('mark[part="highlight"]');
  assert.equal(marks.length, 1);
  assert.equal(marks[0].textContent, 'Ada');

  // highlight-only keeps all rows while still highlighting matches
  table.setAttribute('highlight-only', '');
  assert.equal(table.shadowRoot.querySelectorAll('tbody tr').length, 3);
  assert.equal(table.shadowRoot.querySelectorAll('mark[part="highlight"]').length, 1);

  // Empty state when 0 rows match
  table.removeAttribute('highlight-only');
  table.filter.value = 'zzzz-no-match';
  const emptyCell = table.shadowRoot.querySelector('td[part="empty"]');
  assert.ok(emptyCell);
  assert.equal(emptyCell.textContent, 'No matching rows');

  table.remove();
});

test('Form controls (#34): direct .value and .checked JS property setters reflect without breaking signals', () => {
  const input = document.createElement('el-input');
  document.body.appendChild(input);
  input.value = 'hello';
  assert.equal(input.value.value, 'hello');
  assert.equal(input.getAttribute('value'), 'hello');
  input.value = '';
  assert.equal(input.value.value, '');
  input.remove();

  const ta = document.createElement('el-textarea');
  document.body.appendChild(ta);
  ta.value = 'notes';
  assert.equal(ta.value.value, 'notes');
  ta.value = '';
  assert.equal(ta.value.value, '');
  ta.remove();

  const sel = document.createElement('el-select');
  sel.setAttribute('options', JSON.stringify([{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }]));
  document.body.appendChild(sel);
  sel.value = 'b';
  assert.equal(sel.value.value, 'b');
  assert.equal(sel.getAttribute('value'), 'b');
  sel.remove();

  const sw = document.createElement('el-switch');
  document.body.appendChild(sw);
  sw.checked = true;
  assert.equal(sw.checked.value, true);
  assert.equal(sw.hasAttribute('checked'), true);
  assert.equal(sw.getAttribute('aria-checked'), 'true');
  sw.checked = false;
  assert.equal(sw.checked.value, false);
  assert.equal(sw.hasAttribute('checked'), false);
  sw.remove();

  const cb = document.createElement('el-checkbox');
  document.body.appendChild(cb);
  cb.checked = true;
  assert.equal(cb.checked.value, true);
  assert.equal(cb.hasAttribute('checked'), true);
  cb.checked = false;
  assert.equal(cb.checked.value, false);
  assert.equal(cb.hasAttribute('checked'), false);
  cb.remove();
});

test('el-dialog (#33): backdrop-close ignores clicks whose target was synchronously detached', () => {
  const dialog = document.createElement('el-dialog');
  const stepBtn = document.createElement('button');
  stepBtn.textContent = 'Next Step';
  dialog.appendChild(stepBtn);
  document.body.appendChild(dialog);
  dialog.showModal();
  assert.equal(dialog.open, true);

  // Simulate clicking a button inside the dialog that detaches itself before bubbling to <dialog>
  stepBtn.addEventListener('click', () => { stepBtn.remove(); });
  stepBtn.click();
  assert.equal(dialog.open, true);

  dialog.close();
  dialog.remove();
});

test('el-toaster (#32): sets popover="manual" and promotes to top-layer when toasts appear', () => {
  const toaster = document.createElement('el-toaster');
  let popoverOpen = false;
  let showCalls = 0;
  let hideCalls = 0;
  toaster.showPopover = () => { popoverOpen = true; showCalls++; };
  toaster.hidePopover = () => { popoverOpen = false; hideCalls++; };
  const origMatches = toaster.matches.bind(toaster);
  toaster.matches = (sel) => (sel === ':popover-open' ? popoverOpen : origMatches(sel));

  document.body.appendChild(toaster);
  assert.equal(toaster.getAttribute('popover'), 'manual');

  toaster.show('Saved above modal');
  assert.equal(showCalls >= 1, true);
  assert.equal(popoverOpen, true);

  // Adding a second toast re-promotes above any newly opened dialog
  toaster.info('Second toast');
  assert.equal(showCalls >= 2, true);
  assert.equal(hideCalls >= 1, true);

  toaster.clear();
  toaster.remove();
});

test('el-kbd (#38): supports hide-on-touch and OS-adaptive mod key (⌘ / Ctrl)', () => {
  const kbd = document.createElement('el-kbd');
  kbd.setAttribute('hide-on-touch', '');
  kbd.setAttribute('keys', 'mod+k');
  document.body.appendChild(kbd);

  const caps = Array.from(kbd.shadowRoot.querySelectorAll('.keycap')).map((c) => c.textContent.trim());
  assert.equal(caps.length, 2);
  assert.ok(caps[0] === '⌘' || caps[0] === 'Ctrl', `Expected ⌘ or Ctrl, got ${caps[0]}`);
  assert.equal(caps[1], 'K');

  kbd.remove();
});

