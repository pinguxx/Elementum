import { Elementum, html, css, signal } from '@wcomp/elementum';
import {
  createPressBehavior,
  createDisclosureBehavior,
  createDismissableLayer,
  triggerHaptic,
  announce,
} from '@wcomp/elementum/behaviors';

export class MyActionPanel extends Elementum {
  static observedAttributes = ['label', 'disabled', 'open', 'haptic'];

  label = signal('Actions');
  disabled = signal(false);
  open = signal(false);

  static styles = css`
    :host {
      display: inline-block;
      position: relative;
      font-family: var(--el-font-sans, system-ui, sans-serif);
    }

    button {
      padding: 8px 14px;
      border-radius: var(--el-radius-md, 8px);
      border: 1px solid var(--el-surface-border, #e2e8f0);
      background: var(--el-surface-card, #ffffff);
      color: var(--el-text-primary, #0f172a);
      font-family: inherit;
      font-size: 0.9375rem;
      font-weight: 500;
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
      outline: none;
      transition: background-color 150ms ease, transform 100ms ease;
    }

    button:focus-visible {
      box-shadow: 0 0 0 3px var(--el-focus-ring, rgba(37, 99, 235, 0.4));
    }

    :host([data-pressed]) button {
      transform: scale(0.97);
    }

    @media (hover: hover) and (pointer: fine) {
      button:not([disabled]):hover {
        background: var(--el-surface-muted, #f3f4f6);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      button {
        transition: none;
      }
      :host([data-pressed]) button {
        transform: none;
      }
    }

    .panel {
      margin-top: 8px;
      padding: 14px;
      min-width: 240px;
      border-radius: var(--el-radius-md, 8px);
      border: 1px solid var(--el-surface-border, #e2e8f0);
      background: var(--el-surface-elevated, #ffffff);
      color: var(--el-text-primary, #0f172a);
      box-shadow: var(--el-shadow-popover);
    }
  `;

  attributeChanged(name, _oldVal, newVal) {
    if (name === 'label') this.label.value = newVal || 'Actions';
    if (name === 'disabled') this.disabled.value = this.boolAttr('disabled');
    if (name === 'open') this.open.value = this.boolAttr('open');
    return true;
  }

  rendered() {
    const trigger = this.root.querySelector('button');
    const panel = this.root.querySelector('.panel');

    createPressBehavior(this, trigger, {
      isDisabled: () => this.disabled.value,
      signal: this.signal,
    });

    const disclosure = createDisclosureBehavior(trigger, panel, {
      initialOpen: this.open.value,
      signal: this.signal,
      onOpenChange: (isOpen) => {
        if (this.boolAttr('haptic')) triggerHaptic();
        this.open.value = isOpen;
        this.setHostState('open', isOpen);
        this.emit(isOpen ? 'open' : 'close', { open: isOpen });
        announce(isOpen ? 'Panel opened' : 'Panel closed');
      },
    });

    createDismissableLayer(this, {
      isOpen: () => this.open.value,
      onDismiss: () => disclosure.close(),
      signal: this.signal,
    });
  }

  render() {
    return html`
      <button type="button" part="trigger" ?disabled=${() => this.disabled.value}>
        ${() => this.label.value}
      </button>
      <div class="panel" part="panel">
        <slot></slot>
      </div>
    `;
  }
}

if (!customElements.get('my-action-panel')) {
  customElements.define('my-action-panel', MyActionPanel);
}
