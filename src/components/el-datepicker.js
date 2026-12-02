/**
 * <el-datepicker>
 * Composite Datepicker combining <el-dropdown>, <el-input>, <el-calendar>, and <el-button>.
 */

import { Elementum } from '../elementum.js';
import { html, css } from '../template.js';
import { signal } from '../signal.js';
import './el-dropdown.js';
import './el-input.js';
import './el-calendar.js';
import './el-button.js';

function getTodayString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export class ElDatepicker extends Elementum {
  static formAssociated = true;
  static observedAttributes = ['value', 'placeholder', 'disabled', 'required', 'min', 'max'];

  value = signal('');
  placeholder = signal('Select date...');
  disabled = signal(false);
  required = signal(false);
  min = signal('');
  max = signal('');

  connected() {
    this.required.value = this.hasAttribute('required');
    this.min.value = this.getAttribute('min') || '';
    this.max.value = this.getAttribute('max') || '';
    this.setFormValue(this.value.value);
    this.validate();
  }

  formReset() {
    this.value.value = this.defaultValue;
    this.setFormValue(this.value.value);
    this.validate();
  }

  attributeChanged(name, oldValue, newValue) {
    if (name === 'value') {
      this.value.value = newValue ?? '';
      this.setFormValue(this.value.value);
      this.validate();
    } else if (name === 'placeholder') {
      this.placeholder.value = newValue ?? 'Select date...';
    } else if (name === 'disabled') {
      this.disabled.value = newValue !== null && newValue !== 'false';
    } else if (name === 'required') {
      this.required.value = newValue !== null && newValue !== 'false';
      this.validate();
    } else if (name === 'min') {
      this.min.value = newValue || '';
      this.validate();
    } else if (name === 'max') {
      this.max.value = newValue || '';
      this.validate();
    }
  }

  validate() {
    const val = String(this.value.value || '').trim();
    if (this.required.value && !val) {
      this.setValidity({ valueMissing: true }, 'Please select a date.');
      this.setAttribute('aria-invalid', 'true');
      return false;
    }
    if (val && this.min.value && val < this.min.value) {
      this.setValidity({ rangeUnderflow: true }, `Date must be on or after ${this.min.value}.`);
      this.setAttribute('aria-invalid', 'true');
      return false;
    }
    if (val && this.max.value && val > this.max.value) {
      this.setValidity({ rangeOverflow: true }, `Date must be on or before ${this.max.value}.`);
      this.setAttribute('aria-invalid', 'true');
      return false;
    }
    this.setValidity({});
    this.removeAttribute('aria-invalid');
    return true;
  }

  static styles = css`
    :host {
      display: inline-block;
      font-family: inherit;
    }

    el-dropdown {
      width: 100%;
    }

    .calendar-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: var(--el-spacing-sm, 8px);
      padding-top: var(--el-spacing-xs, 4px);
      border-top: 1px solid var(--el-surface-border, #e5e7eb);
    }

    .icon-prefix {
      font-size: 1rem;
      cursor: pointer;
    }

    .clear-btn {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 0.875rem;
      color: var(--el-text-muted, #6b7280);
      padding: 2px 6px;
      border-radius: var(--el-radius-sm, 4px);
    }

    .clear-btn:hover {
      background: var(--el-surface-muted, #f3f4f6);
      color: var(--el-text-base, #111827);
    }
  `;

  #getDropdown() {
    return this.root.querySelector('el-dropdown');
  }

  #isOutOfRange(dateStr) {
    if (!dateStr) return false;
    return (Boolean(this.min.value) && dateStr < this.min.value) ||
      (Boolean(this.max.value) && dateStr > this.max.value);
  }

  #parseTypedDate(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    let y;
    let m;
    let d;
    const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
    const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    if (iso) {
      [, y, m, d] = iso.map(Number);
    } else if (us) {
      [, m, d, y] = us.map(Number);
    } else {
      return null;
    }
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  #commitTypedInput = (e) => {
    const raw = e?.detail?.value ?? e?.target?.value ?? '';
    const parsed = this.#parseTypedDate(raw);
    if (parsed === null) {
      const inputEl = this.root.querySelector('el-input');
      if (inputEl) inputEl.value.value = this.value.value;
      return;
    }
    if (parsed !== this.value.value) {
      this.value.value = parsed;
      this.setFormValue(parsed);
      const valid = this.validate();
      if (valid) this.emit('change', { value: parsed });
    }
  };

  #onInputKeyDown = (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      this.#commitTypedInput(e);
      this.#getDropdown()?.close();
    } else if (e.key === 'ArrowDown' && !this.disabled.value) {
      e.preventDefault();
      this.#getDropdown()?.open();
      this.root.querySelector('el-calendar')?.focusActiveDay?.();
    }
  };

  #onDateSelect = (e) => {
    const selected = e.detail.date;
    if (this.#isOutOfRange(selected)) return;
    this.value.value = selected;
    this.setFormValue(selected);
    this.validate();
    this.emit('change', { value: selected });
    this.#getDropdown()?.close();
  };

  #selectToday = () => {
    const today = getTodayString();
    if (this.#isOutOfRange(today)) return;
    this.value.value = today;
    this.setFormValue(today);
    this.validate();
    this.emit('change', { value: today });
    this.#getDropdown()?.close();
  };

  #clear = (e) => {
    e?.stopPropagation();
    this.value.value = '';
    this.setFormValue('');
    this.validate();
    this.emit('change', { value: '' });
  };

  render() {
    return html`
      <el-dropdown part="dropdown">
        <!-- TRIGGER: The Input Component -->
        <el-input
          slot="trigger"
          part="input"
          .value=${this.value}
          placeholder=${this.placeholder}
          ?disabled=${this.disabled}
          @change=${this.#commitTypedInput}
          @keydown=${this.#onInputKeyDown}
        >
          <span slot="prefix" class="icon-prefix">📅</span>
          ${() =>
            this.value.value
              ? html`
                  <button
                    slot="suffix"
                    type="button"
                    class="clear-btn"
                    title="Clear date"
                    @click=${this.#clear}
                  >
                    ✕
                  </button>
                `
              : ''}
        </el-input>

        <!-- DROPDOWN CONTENT: Calendar & Quick Action Buttons -->
        <div part="panel-content">
          <el-calendar
            .value=${this.value}
            min=${this.min}
            max=${this.max}
            @select=${this.#onDateSelect}
          ></el-calendar>

          <div class="calendar-footer">
            <el-button
              variant="ghost"
              size="sm"
              @click=${this.#clear}
            >
              Clear
            </el-button>
            <el-button
              variant="primary"
              size="sm"
              ?disabled=${() => this.#isOutOfRange(getTodayString())}
              @click=${this.#selectToday}
            >
              Today
            </el-button>
          </div>
        </div>
      </el-dropdown>
    `;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('el-datepicker')) {
  customElements.define('el-datepicker', ElDatepicker);
}
