/**
 * Elementum Bones Engine & Registry
 * Zero-dependency, pure-JS engine for auto-generated skeleton loading screens.
 * Works identically in browsers, Node.js Declarative Shadow DOM SSR, and Edge runtimes.
 *
 * Compact tuple format:
 *   [xPct, yPx, wPct, hPx, rPx]
 */

const registry = new Map();
const listeners = new Set();

/**
 * Custom elements treated as single atomic skeleton bones instead of recursing
 * into their internal Shadow DOM chrome.
 */
export const ATOMIC_BONE_TAGS = new Set([
  'EL-AVATAR',
  'EL-BUTTON',
  'EL-BADGE',
  'EL-CHIP',
  'EL-TAG',
  'EL-INPUT',
  'EL-TEXTAREA',
  'EL-SELECT',
  'EL-SWITCH',
  'EL-CHECKBOX',
  'EL-RADIO',
  'EL-PROGRESS',
  'EL-SLIDER',
  'EL-RATING',
  'EL-SPINNER',
  'EL-KBD',
  'EL-CODE-BLOCK',
  'EL-SPARKLINE',
  'EL-CHART',
  'EL-IMAGE',
  'EL-ICON',
  'EL-DATE-PICKER',
  'EL-COLOR-PICKER',
  'EL-FILE-UPLOAD',
  'EL-OTP-INPUT',
  'EL-STEPPER',
  'EL-COMBOBOX',
  'EL-AUTOCOMPLETE',
  'EL-MULTI-SELECT',
  'EL-TOGGLE',
  'EL-COPY-BUTTON',
  'EL-THEME-SWITCH',
  'EL-SEARCH-BAR',
  'EL-NUMBER-INPUT',
  'EL-SLIDE-TO-CONFIRM',
  'EL-LINK',
  'EL-LINK-PREVIEW',
]);

const LEAF_HTML_TAGS = new Set([
  'IMG',
  'SVG',
  'VIDEO',
  'CANVAS',
  'INPUT',
  'BUTTON',
  'TEXTAREA',
  'SELECT',
  'HR',
]);

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function notifyListeners(name) {
  for (const listener of listeners) {
    try {
      listener(name);
    } catch {
      // Isolate subscriber errors so all listeners still receive updates
    }
  }
}

/**
 * Registers a bone definition by name, or multiple definitions from a map object.
 */
export function registerBones(nameOrMap, definition) {
  if (typeof nameOrMap === 'string') {
    if (definition && typeof definition === 'object') {
      registry.set(nameOrMap, definition);
      notifyListeners(nameOrMap);
    }
    return;
  }
  if (nameOrMap && typeof nameOrMap === 'object') {
    for (const [key, def] of Object.entries(nameOrMap)) {
      if (def && typeof def === 'object') {
        registry.set(key, def);
        notifyListeners(key);
      }
    }
  }
}

/**
 * Retrieves a registered bone definition by name.
 */
export function getBones(name) {
  if (!name) return null;
  return registry.get(name) ?? null;
}

/**
 * Checks whether a bone definition is registered for `name`.
 */
export function hasBones(name) {
  if (!name) return false;
  return registry.has(name);
}

/**
 * Removes a single registered bone definition, or clears the entire registry.
 */
export function clearBones(name) {
  if (name === undefined) {
    registry.clear();
    notifyListeners(null);
    return;
  }
  if (registry.delete(name)) {
    notifyListeners(name);
  }
}

/**
 * Subscribes to registry updates. Returns an unsubscribe function.
 */
export function subscribeBones(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Selects the best matching BoneSnapshot for a given container width.
 * Picks the largest numeric breakpoint <= containerWidth, or the smallest
 * available breakpoint if all are larger than containerWidth.
 */
export function selectBoneSnapshot(definition, containerWidth) {
  if (!definition || typeof definition !== 'object') return null;
  if (Array.isArray(definition.bones)) return definition;

  const bps = definition.breakpoints;
  if (!bps || typeof bps !== 'object') return null;

  const entries = Object.keys(bps)
    .map((k) => ({ key: k, width: Number(k), snap: bps[k] }))
    .filter((e) => Number.isFinite(e.width) && e.snap && Array.isArray(e.snap.bones))
    .sort((a, b) => a.width - b.width);

  if (entries.length === 0) return null;
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return entries[entries.length - 1].snap;
  }

  let selected = entries[0].snap;
  for (const entry of entries) {
    if (entry.width <= containerWidth) {
      selected = entry.snap;
    } else {
      break;
    }
  }
  return selected;
}

function parseRadiusPx(value) {
  if (!value || typeof value !== 'string') return 0;
  const first = value.trim().split(/\s+/)[0];
  const parsed = Number.parseFloat(first);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function getSafeComputedStyle(el) {
  if (typeof getComputedStyle !== 'function') return null;
  try {
    return getComputedStyle(el);
  } catch {
    return null;
  }
}

function hasDirectText(el) {
  const nodes = el.childNodes;
  if (!nodes) return false;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.nodeType === 3 && node.textContent && node.textContent.trim().length > 0) {
      return true;
    }
  }
  return false;
}

function getAtomicRadius(el, style, tag) {
  if (tag === 'EL-AVATAR') {
    const shape = typeof el.getAttribute === 'function' ? el.getAttribute('shape') : null;
    if (shape !== 'square') return 9999;
  }
  let r = parseRadiusPx(style?.borderRadius);
  if (r <= 0 && el.shadowRoot) {
    const inner = el.shadowRoot.firstElementChild?.nodeName === 'STYLE'
      ? el.shadowRoot.querySelector('*:not(style)')
      : el.shadowRoot.firstElementChild;
    if (inner) {
      const innerStyle = getSafeComputedStyle(inner);
      r = parseRadiusPx(innerStyle?.borderRadius);
    }
  }
  if (r <= 0 && (tag === 'EL-BADGE' || tag === 'EL-CHIP' || tag === 'EL-TAG')) {
    return 9999;
  }
  return r > 0 ? round1(r) : 6;
}

function isNearDuplicate(bones, next) {
  for (let i = 0; i < bones.length; i++) {
    const b = bones[i];
    if (
      Math.abs(b[0] - next[0]) <= 0.8 &&
      Math.abs(b[1] - next[1]) <= 1.5 &&
      Math.abs(b[2] - next[2]) <= 0.8 &&
      Math.abs(b[3] - next[3]) <= 1.5
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts a compact, responsive BoneSnapshot from a live DOM element.
 * Traverses Shadow DOM boundaries and <slot> assigned elements while treating
 * atomic Elementum components as single clean bones.
 */
export function extractBonesFromElement(rootEl, options = {}) {
  if (!rootEl || typeof rootEl.getBoundingClientRect !== 'function') return null;

  const maxBones = Number.isFinite(options.maxBones) ? options.maxBones : 120;
  const minSize = Number.isFinite(options.minSize) ? options.minSize : 4;

  const rootRect = rootEl.getBoundingClientRect();
  if (!rootRect || rootRect.width <= 0 || rootRect.height <= 0) {
    return null;
  }

  const bones = [];

  const pushBone = (rect, radius) => {
    if (bones.length >= maxBones) return;
    if (!rect || rect.width < minSize || rect.height < minSize) return;
    const xPct = round2(Math.max(0, ((rect.left - rootRect.left) / rootRect.width) * 100));
    const yPx = round1(Math.max(0, rect.top - rootRect.top));
    const wPct = round2(Math.min(100 - xPct, (rect.width / rootRect.width) * 100));
    const hPx = round1(rect.height);
    if (wPct <= 0 || hPx <= 0) return;
    const rPx = round1(Math.max(0, radius));
    const tuple = [xPct, yPx, wPct, hPx, rPx];
    if (!isNearDuplicate(bones, tuple)) {
      bones.push(tuple);
    }
  };

  const walk = (node) => {
    if (!node || bones.length >= maxBones || node.nodeType !== 1) return;

    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'TEMPLATE') return;

    if (tag === 'SLOT') {
      if (typeof node.assignedElements === 'function') {
        const assigned = node.assignedElements({ flatten: true });
        for (let i = 0; i < assigned.length; i++) walk(assigned[i]);
      }
      return;
    }

    const boneAttr = typeof node.getAttribute === 'function' ? node.getAttribute('data-bone') : null;
    if (boneAttr === 'ignore') return;
    if (typeof node.getAttribute === 'function' && node.getAttribute('aria-hidden') === 'true') {
      return;
    }

    const style = getSafeComputedStyle(node);
    if (style) {
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return;
      }
    }

    const rect = typeof node.getBoundingClientRect === 'function' ? node.getBoundingClientRect() : null;
    if (!rect || rect.width < minSize || rect.height < minSize) return;

    if (boneAttr === 'circle' || boneAttr === 'pill') {
      pushBone(rect, 9999);
      return;
    }
    if (boneAttr === 'solid') {
      pushBone(rect, parseRadiusPx(style?.borderRadius) || 6);
      return;
    }

    if (ATOMIC_BONE_TAGS.has(tag)) {
      pushBone(rect, getAtomicRadius(node, style, tag));
      return;
    }

    if (LEAF_HTML_TAGS.has(tag)) {
      const r = parseRadiusPx(style?.borderRadius);
      pushBone(rect, r > 0 ? r : tag === 'HR' ? 2 : 6);
      return;
    }

    const childElements = node.children ? Array.from(node.children) : [];
    const shadowChildren = node.shadowRoot?.children ? Array.from(node.shadowRoot.children) : [];

    if (hasDirectText(node) && childElements.length === 0) {
      const r = parseRadiusPx(style?.borderRadius);
      pushBone(rect, r > 0 ? r : 4);
      return;
    }

    if (hasDirectText(node)) {
      pushBone(rect, parseRadiusPx(style?.borderRadius) || 4);
    }

    if (childElements.length > 0) {
      for (let i = 0; i < childElements.length; i++) walk(childElements[i]);
    } else if (shadowChildren.length > 0) {
      for (let i = 0; i < shadowChildren.length; i++) walk(shadowChildren[i]);
    }
  };

  const startChildren = rootEl.children ? Array.from(rootEl.children) : [];
  for (let i = 0; i < startChildren.length; i++) {
    walk(startChildren[i]);
  }

  return {
    w: round1(rootRect.width),
    h: round1(rootRect.height),
    bones,
  };
}

function sanitizeNumber(val) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Formats a BoneTuple [xPct, yPx, wPct, hPx, rPx] into a safe inline CSS style string.
 */
export function formatBoneStyle(bone) {
  if (!Array.isArray(bone) || bone.length < 4) return '';
  const x = sanitizeNumber(bone[0]);
  const y = sanitizeNumber(bone[1]);
  const w = sanitizeNumber(bone[2]);
  const h = sanitizeNumber(bone[3]);
  const r = bone.length >= 5 ? sanitizeNumber(bone[4]) : 4;
  return `left:${x}%;top:${y}px;width:${w}%;height:${h}px;border-radius:${r}px;`;
}
