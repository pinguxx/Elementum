/**
 * <el-bones>
 * Auto-generated, layout-matching skeleton loading boundary.
 * Supports both:
 *   1. Build-time snapshot mode (`name="..."` backed by `registerBones` + DSD SSR)
 *   2. Runtime `auto` mode (`auto` extracts bones from slotted content or `slot="fixture"`)
 */

import { Elementum } from '../elementum.js';
import { html, css } from '../template.js';
import { signal } from '../signal.js';
import {
  getBones,
  subscribeBones,
  selectBoneSnapshot,
  extractBonesFromElement,
  formatBoneStyle,
} from '../bones.js';

export class ElBones extends Elementum {
  static observedAttributes = ['name', 'loading', 'auto', 'animation', 'min-height'];

  name = signal('');
  loading = signal(false);
  auto = signal(false);
  animation = signal('wave'); // 'wave' | 'pulse' | 'none'
  minHeight = signal('');
  #autoSnapshot = signal(null);
  #containerWidth = signal(0);
  #registryTick = signal(0);
  #unsubBones = null;
  #resizeObserver = null;
  #rafId = null;

  static styles = css`
    :host {
      display: block;
      position: relative;
      box-sizing: border-box;
      width: 100%;
    }

    .container {
      position: relative;
      width: 100%;
      box-sizing: border-box;
    }

    .content {
      width: 100%;
      box-sizing: border-box;
    }

    .content.is-masked {
      opacity: 0;
      pointer-events: none;
      user-select: none;
    }

    .content.is-hidden {
      display: none;
    }

    .fixture {
      display: none;
    }

    .fixture.is-measuring {
      display: block;
      opacity: 0;
      pointer-events: none;
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: -1;
    }

    .bones {
      position: relative;
      width: 100%;
      box-sizing: border-box;
      overflow: hidden;
    }

    .bones.is-overlay {
      position: absolute;
      inset: 0;
      z-index: 1;
    }

    .bone {
      position: absolute;
      box-sizing: border-box;
      background: var(--el-skeleton-bg, #e2e8f0);
      overflow: hidden;
    }

    .bones.anim-wave .bone::after {
      content: '';
      position: absolute;
      inset: 0;
      transform: translateX(-100%);
      background: linear-gradient(
        90deg,
        transparent 0%,
        var(--el-skeleton-shimmer, rgba(255, 255, 255, 0.5)) 50%,
        transparent 100%
      );
      animation: el-bones-wave 1.6s infinite ease-in-out;
    }

    .bones.anim-pulse .bone {
      animation: el-bones-pulse 1.8s infinite ease-in-out;
    }

    .bones-fallback {
      width: 100%;
      min-height: 36px;
      border-radius: var(--el-radius-md, 8px);
      background: var(--el-skeleton-bg, #e2e8f0);
      position: relative;
      overflow: hidden;
    }

    .bones.anim-wave .bones-fallback::after {
      content: '';
      position: absolute;
      inset: 0;
      transform: translateX(-100%);
      background: linear-gradient(
        90deg,
        transparent 0%,
        var(--el-skeleton-shimmer, rgba(255, 255, 255, 0.5)) 50%,
        transparent 100%
      );
      animation: el-bones-wave 1.6s infinite ease-in-out;
    }

    .bones.anim-pulse .bones-fallback {
      animation: el-bones-pulse 1.8s infinite ease-in-out;
    }

    @keyframes el-bones-wave {
      0% {
        transform: translateX(-100%);
      }
      100% {
        transform: translateX(100%);
      }
    }

    @keyframes el-bones-pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: 0.35;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  `;

  connected() {
    this.#syncAttrs();

    if (!this.#unsubBones) {
      this.#unsubBones = subscribeBones((changedName) => {
        if (changedName === null || changedName === this.name.value) {
          this.#registryTick.value++;
        }
      });
    }

    if (typeof ResizeObserver !== 'undefined' && !this.#resizeObserver) {
      this.#resizeObserver = new ResizeObserver((entries) => {
        const width = entries?.[0]?.contentRect?.width;
        if (Number.isFinite(width) && width > 0) {
          this.#containerWidth.value = width;
        }
        if (this.loading.value && this.auto.value) {
          this.remeasure();
        }
      });
      this.#resizeObserver.observe(this);
    }

    const rect = typeof this.getBoundingClientRect === 'function' ? this.getBoundingClientRect() : null;
    if (rect && rect.width > 0) {
      this.#containerWidth.value = rect.width;
    }

    if (this.loading.value && this.auto.value && !this.#getRegisteredSnapshot()) {
      this.remeasure();
    }
  }

  disconnected() {
    if (this.#unsubBones) {
      this.#unsubBones();
      this.#unsubBones = null;
    }
    if (this.#resizeObserver) {
      this.#resizeObserver.disconnect();
      this.#resizeObserver = null;
    }
    if (this.#rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
  }

  attributeChanged(name) {
    this.#syncAttrs();
    if ((name === 'loading' || name === 'auto' || name === 'name') && this.loading.value && this.auto.value) {
      if (!this.#getRegisteredSnapshot()) {
        this.remeasure();
      }
    }
    return true;
  }

  #syncAttrs() {
    this.name.value = this.getAttribute('name') || '';
    this.loading.value = this.hasAttribute('loading');
    this.auto.value = this.hasAttribute('auto');
    const anim = this.getAttribute('animation') || 'wave';
    this.animation.value = anim === 'pulse' || anim === 'none' ? anim : 'wave';
    this.minHeight.value = this.getAttribute('min-height') || '';
  }

  #getRegisteredSnapshot() {
    const n = this.name.value;
    if (!n) return null;
    const def = getBones(n);
    if (!def) return null;
    const w = this.#containerWidth.value || 1280;
    return selectBoneSnapshot(def, w);
  }

  #onSlotChange = () => {
    if (this.loading.value && this.auto.value && !this.#getRegisteredSnapshot()) {
      this.remeasure();
    }
  };

  /**
   * Triggers a fresh DOM measurement of the slotted content (or fixture slot)
   * when running in `auto` mode.
   */
  remeasure() {
    if (typeof this.getBoundingClientRect !== 'function') return null;

    const run = () => {
      this.#rafId = null;
      const contentEl = this.shadowRoot?.querySelector('.content') || null;
      const fixtureEl = this.shadowRoot?.querySelector('.fixture') || null;

      let target = null;
      if (contentEl && typeof contentEl.getBoundingClientRect === 'function') {
        const cr = contentEl.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0) {
          target = contentEl;
        }
      }

      if (!target && fixtureEl) {
        fixtureEl.classList.add('is-measuring');
        const fr = fixtureEl.getBoundingClientRect();
        if (fr.width > 0 && fr.height > 0) {
          const snap = extractBonesFromElement(fixtureEl);
          fixtureEl.classList.remove('is-measuring');
          if (snap && snap.bones.length > 0) {
            this.#autoSnapshot.value = snap;
            return snap;
          }
        }
        fixtureEl.classList.remove('is-measuring');
      }

      const rootToMeasure = target || this;
      const snap = extractBonesFromElement(rootToMeasure);
      if (snap && snap.bones.length > 0) {
        this.#autoSnapshot.value = snap;
      }
      return snap;
    };

    if (typeof requestAnimationFrame === 'function') {
      if (this.#rafId !== null) {
        cancelAnimationFrame(this.#rafId);
      }
      this.#rafId = requestAnimationFrame(run);
      return null;
    }
    return run();
  }

  /**
   * Immediately measures slotted content synchronously and returns the BoneSnapshot.
   */
  measureNow() {
    const contentEl = this.shadowRoot?.querySelector('.content') || null;
    const fixtureEl = this.shadowRoot?.querySelector('.fixture') || null;
    let snap = null;

    if (contentEl) {
      const cr = contentEl.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        snap = extractBonesFromElement(contentEl);
      }
    }

    if ((!snap || snap.bones.length === 0) && fixtureEl) {
      fixtureEl.classList.add('is-measuring');
      snap = extractBonesFromElement(fixtureEl);
      fixtureEl.classList.remove('is-measuring');
    }

    if (!snap || snap.bones.length === 0) {
      snap = extractBonesFromElement(this);
    }

    if (snap && snap.bones.length > 0) {
      this.#autoSnapshot.value = snap;
    }
    return snap;
  }

  render() {
    const renderBonesContent = () => {
      void this.#registryTick.value;
      const isLoading = this.loading.value;
      if (!isLoading) return '';

      const regSnap = this.#getRegisteredSnapshot();
      const autoSnap = this.auto.value ? this.#autoSnapshot.value : null;
      const activeSnap = regSnap || autoSnap;
      const isOverlay = !regSnap && Boolean(autoSnap);
      const anim = this.animation.value || 'wave';
      const minH = (this.minHeight.value || '').trim();

      const styleParts = [];
      if (activeSnap?.h > 0) {
        styleParts.push(`min-height:${activeSnap.h}px;`);
      } else if (minH) {
        styleParts.push(`min-height:${minH};`);
      }

      const boneClass = `bones anim-${anim}${isOverlay ? ' is-overlay' : ''}`;
      const boneItems = activeSnap?.bones?.length
        ? activeSnap.bones.map(
            (b) => html`<span class="bone" part="bone" style=${formatBoneStyle(b)}></span>`
          )
        : html`<div class="bones-fallback" part="bone" style=${minH ? `min-height:${minH};` : ''}></div>`;

      return html`
        <div
          class=${boneClass}
          part="bones"
          role="status"
          aria-live="polite"
          aria-busy="true"
          aria-label="Loading..."
          style=${styleParts.join(' ')}
        >
          ${boneItems}
        </div>
      `;
    };

    const contentClass = () => {
      void this.#registryTick.value;
      if (!this.loading.value) return 'content';
      return this.#getRegisteredSnapshot() ? 'content is-hidden' : 'content is-masked';
    };

    const contentAriaHidden = () => (this.loading.value ? 'true' : null);

    return html`
      <div class="container" part="container">
        ${renderBonesContent}
        <div class=${contentClass} aria-hidden=${contentAriaHidden} ?inert=${() => this.loading.value}>
          <slot @slotchange=${this.#onSlotChange}></slot>
        </div>
        <div class="fixture" aria-hidden="true" inert>
          <slot name="fixture" @slotchange=${this.#onSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('el-bones')) {
  customElements.define('el-bones', ElBones);
}
