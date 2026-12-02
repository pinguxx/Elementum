/**
 * <el-select>
 * Form-associated select component with custom styling and design tokens.
 */

import { Elementum } from '../elementum.js';
import { html, css } from '../template.js';
import { signal } from '../signal.js';

export class ElSelect extends Elementum {
  static formAssociated = true;
  static observedAttributes = ['value', 'placeholder', 'disabled', 'name', 'required', 'options'];

  value = signal('');
  placeholder = signal('');
  disabled = signal(false);
  name = signal('');
  required = signal(false);
  options = signal([]); // [{ label, value }]
  #announcement = signal('');
  #typeBuffer = '';
  #typeTimer = null;

  static styles = css`
    :host {
      display: inline-block;
      width: 100%;
      font-family: inherit;
    }

    .wrapper {
      position: relative;
      display: flex;
      align-items: center;
      background: var(--el-surface-base, #ffffff);
      border: 1px solid var(--el-surface-border, #e5e7eb);
      border-radius: var(--el-radius-md, 8px);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
      height: 40px;
      box-sizing: border-box;
    }

    .wrapper:focus-within {
      border-color: var(--el-color-primary, #2563eb);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
    }

    select {
      flex: 1;
      width: 100%;
      height: 100%;
      border: none;
      outline: none;
      background: transparent;
      padding: 0 var(--el-spacing-md, 16px);
      padding-right: 32px;
      font-family: inherit;
      font-size: 0.9375rem;
      color: var(--el-text-base, #111827);
      cursor: pointer;
      appearance: none;
    }

    select:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    @media (hover: none) and (pointer: coarse), (max-width: 640px) {
      select {
        font-size: 16px !important;
      }
    }

    .arrow {
      position: absolute;
      right: 12px;
      pointer-events: none;
      font-size: 0.75rem;
      color: var(--el-text-muted, #6b7280);
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    @media (pointer: coarse) {
      select {
        font-size: max(16px, 1em);
      }
    }
  `;

  connected() {
    this.required.value = this.hasAttribute('required');
    this.#scanOptions();
    if (!this.value.value && !this.hasAttribute('placeholder') && this.options.value.length > 0) {
      this.value.value = this.options.value[0].value;
    }
    this.setFormValue(this.value.value);
    this.validate();

    const observer = new MutationObserver(() => {
      this.#scanOptions();
      if (!this.value.value && !this.hasAttribute('placeholder') && this.options.value.length > 0) {
        this.value.value = this.options.value[0].value;
        this.setFormValue(this.value.value);
      }
      this.validate();
    });
    observer.observe(this, { childList: true, subtree: true });
    this.signal.addEventListener('abort', () => {
      observer.disconnect();
      if (this.#typeTimer) clearTimeout(this.#typeTimer);
    });
  }

  formReset() {
    const initial = this.defaultValue;
    this.value.value = initial;
    this.setFormValue(initial);
    this.validate();
  }

  attributeChanged(name, oldValue, newValue) {
    if (name === 'value') {
      this.value.value = newValue ?? '';
      this.setFormValue(this.value.value);
      this.validate();
    } else if (name === 'disabled') {
      this.disabled.value = newValue !== null && newValue !== 'false';
    } else if (name === 'placeholder') {
      this.placeholder.value = newValue ?? '';
    } else if (name === 'required') {
      this.required.value = newValue !== null && newValue !== 'false';
      this.validate();
    } else if (name === 'options') {
      this.#scanOptions();
      if (!this.value.value && !this.hasAttribute('placeholder') && this.options.value.length > 0) {
        this.value.value = this.options.value[0].value;
        this.setFormValue(this.value.value);
      }
      this.validate();
    }
  }

  validate() {
    const val = String(this.value.value || '');
    const selectEl = this.root?.querySelector?.('select');

    if (this.required.value && !val.trim()) {
      this.setValidity({ valueMissing: true }, 'Please select an item in the list.', selectEl);
      this.setAttribute('aria-invalid', 'true');
      return false;
    }

    this.setValidity({});
    this.removeAttribute('aria-invalid');
    return true;
  }

  #scanOptions() {
    const rawOptions = Array.from(this.querySelectorAll('option')).map((opt) => ({
      label: opt.textContent.trim(),
      value: opt.value || opt.textContent.trim(),
    }));

    if (rawOptions.length > 0) {
      this.options.value = rawOptions;
      return;
    }

    const optAttr = this.getAttribute('options');
    if (optAttr) {
      try {
        const parsed = JSON.parse(optAttr);
        if (Array.isArray(parsed)) {
          this.options.value = parsed.map(o => typeof o === 'string' ? { label: o, value: o } : { label: o.label || o.value, value: o.value || o.label });
          return;
        }
      } catch (e) {
        this.options.value = optAttr.split(',').map(s => s.trim()).filter(Boolean).map(s => ({ label: s, value: s }));
        return;
      }
    }

    this.options.value = [];
  }

  #activeDescendantId() {
    const idx = this.options.value.findIndex((opt) => opt.value === this.value.value);
    return idx >= 0 ? `opt-${idx}` : null;
  }

  #onKeyDown = (e) => {
    if (this.disabled.value || e.isComposing || e.keyCode === 229) return;
    if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey) return;

    this.#typeBuffer += e.key.toLocaleLowerCase();
    if (this.#typeTimer) clearTimeout(this.#typeTimer);
    this.#typeTimer = setTimeout(() => {
      this.#typeBuffer = '';
    }, 500);

    const match = this.options.value.find((opt) =>
      String(opt.label || '').toLocaleLowerCase().startsWith(this.#typeBuffer)
    );
    if (!match) return;

    e.preventDefault();
    if (match.value !== this.value.value) {
      this.value.value = match.value;
      const selectEl = this.root?.querySelector?.('select');
      if (selectEl) selectEl.value = match.value;
      this.setFormValue(match.value);
      this.validate();
      this.#announcement.value = match.label;
      this.emit('change', { value: match.value });
    }
  };

  #onChange = (e) => {
    const val = e.target.value;
    this.value.value = val;
    this.setFormValue(val);
    this.validate();
    const match = this.options.value.find((opt) => opt.value === val);
    if (match) this.#announcement.value = match.label;
    this.emit('change', { value: val });
  };

  render() {
    return html`
      <div class="wrapper" part="wrapper">
        <select
          part="select"
          aria-label=${() => this.getAttribute('aria-label') || this.placeholder.value || this.getAttribute('name') || 'Select option'}
          aria-activedescendant=${() => this.#activeDescendantId()}
          ?disabled=${this.disabled}
          @change=${this.#onChange}
          @keydown=${this.#onKeyDown}
        >
          ${() =>
            this.placeholder.value
              ? html`
                  <option value="" disabled ?selected=${() => !this.value.value}>
                    ${this.placeholder}
                  </option>
                `
              : ''}
          ${() =>
            this.options.value.map(
              (opt, idx) => html`
                <option
                  id=${`opt-${idx}`}
                  value=${opt.value}
                  ?selected=${() => this.value.value === opt.value}
                >
                  ${opt.label}
                </option>
              `
            )}
        </select>
        <span class="arrow">▼</span>
        <span class="sr-only" aria-live="polite" aria-atomic="true">${() => this.#announcement.value}</span>
      </div>
    `;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('el-select')) {
  customElements.define('el-select', ElSelect);
}
