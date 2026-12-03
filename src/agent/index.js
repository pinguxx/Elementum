/**
 * @wcomp/elementum/agent — Shadow-DOM-Aware Agent Runtime Bridge (WebMCP)
 * Lets AI agents inspect live Elementum interfaces (`snapshot`) and operate them
 * semantically (`act`) across open Shadow DOM boundaries without brittle CSS scraping.
 *
 * Experimental: distinguishes declared semantics (roles/attributes) from verified accessibility
 * by surfacing structural `warnings` on `snapshot()`, rejecting stale refs, disabled controls,
 * and ambiguous duplicate-name matches.
 */

const INTERACTIVE_ROLES = new Set([
  'button',
  'link',
  'textbox',
  'searchbox',
  'combobox',
  'checkbox',
  'switch',
  'radio',
  'tab',
  'menuitem',
  'option',
  'slider',
  'spinbutton',
  'dialog',
  'alertdialog',
  'listbox',
]);

const INTERACTIVE_NATIVE_TAGS = new Set(['button', 'a', 'input', 'select', 'textarea', 'dialog']);

const LEAF_CUSTOM_TAGS = new Set([
  'el-button',
  'el-input',
  'el-textarea',
  'el-select',
  'el-checkbox',
  'el-switch',
  'el-radio',
  'el-slider',
  'el-otp-input',
  'el-number-field',
  'el-autocomplete',
  'el-datepicker',
  'el-chip',
  'el-toggle',
  'el-theme-switch',
  'el-rating',
]);

const ROLES_REQUIRING_NAME = new Set([
  'button',
  'link',
  'textbox',
  'searchbox',
  'combobox',
  'checkbox',
  'switch',
  'radio',
  'slider',
  'dialog',
  'alertdialog',
]);

const lastSnapshotRefs = new WeakMap();

function isHiddenOrInert(el) {
  if (!el || el.nodeType !== 1) return true;
  if (el.hidden || el.hasAttribute('inert') || el.getAttribute('aria-hidden') === 'true') return true;
  if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return true;
  return false;
}

function isDisabled(el) {
  if (!el) return false;
  return Boolean(
    el.hasAttribute?.('disabled') ||
    el.disabled === true ||
    el.disabled?.value === true ||
    el.getAttribute?.('aria-disabled') === 'true'
  );
}

function inferRole(el) {
  const explicit = el.getAttribute?.('role');
  if (explicit) return explicit;
  const tag = (el.tagName || '').toLowerCase();
  if (tag === 'button' || tag === 'el-button' || tag === 'el-toggle') return 'button';
  if (tag === 'a' || tag === 'el-route-link') return 'link';
  if (tag === 'input' || tag === 'el-input' || tag === 'el-textarea' || tag === 'textarea' || tag === 'el-number-field' || tag === 'el-otp-input') return 'textbox';
  if (tag === 'select' || tag === 'el-select' || tag === 'el-autocomplete' || tag === 'el-datepicker') return 'combobox';
  if (tag === 'el-checkbox') return 'checkbox';
  if (tag === 'el-switch' || tag === 'el-theme-switch') return 'switch';
  if (tag === 'el-radio') return 'radio';
  if (tag === 'el-tab') return 'tab';
  if (tag === 'el-slider') return 'slider';
  if (tag === 'el-dialog' || tag === 'dialog' || tag === 'el-drawer') return 'dialog';
  if (tag === 'el-alert-dialog') return 'alertdialog';
  if (tag === 'el-popover' || tag === 'el-dropdown') return 'region';
  if (tag === 'el-accordion-item' || tag === 'el-collapsible') return 'button';
  if (tag === 'el-command-item') return 'option';
  return null;
}

function getAccessibleName(el) {
  const ariaLabel = el.getAttribute?.('aria-label');
  if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();
  const labelledBy = el.getAttribute?.('aria-labelledby');
  if (labelledBy && typeof document !== 'undefined') {
    const rootNode = el.getRootNode?.() || document;
    const labelEl = rootNode.getElementById?.(labelledBy) || document.getElementById?.(labelledBy);
    if (labelEl?.textContent?.trim()) return labelEl.textContent.trim().slice(0, 120);
  }
  const labelAttr = el.getAttribute?.('label') || el.getAttribute?.('title') || el.getAttribute?.('heading') || el.getAttribute?.('placeholder');
  if (labelAttr && labelAttr.trim()) return labelAttr.trim();
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (text) return text.slice(0, 120);
  return '';
}

function auditDeclaredSemantics(el, role, name) {
  const warnings = [];
  if (ROLES_REQUIRING_NAME.has(role) && !name) {
    warnings.push(`Missing accessible name on <${el.tagName.toLowerCase()}> (role="${role}")`);
  }
  const expanded = el.getAttribute?.('aria-expanded');
  if (expanded !== null && expanded !== undefined && expanded !== 'true' && expanded !== 'false') {
    warnings.push(`Invalid aria-expanded="${expanded}" on <${el.tagName.toLowerCase()}>`);
  }
  const checked = el.getAttribute?.('aria-checked');
  if (checked !== null && checked !== undefined && !['true', 'false', 'mixed'].includes(checked)) {
    warnings.push(`Invalid aria-checked="${checked}" on <${el.tagName.toLowerCase()}>`);
  }
  return warnings;
}

function readValue(el) {
  if (el.value !== undefined && el.value !== null) {
    if (typeof el.value === 'object' && 'value' in el.value) return el.value.value;
    if (typeof el.value === 'string' || typeof el.value === 'number') return el.value;
  }
  return el.getAttribute?.('value') ?? undefined;
}

function readState(el) {
  const state = {};
  const dataState = el.getAttribute?.('data-state');
  if (dataState) state.dataState = dataState;

  if (isDisabled(el)) state.disabled = true;
  if (el.checked === true || el.checked?.value === true || el.hasAttribute?.('checked') || el.getAttribute?.('aria-checked') === 'true') {
    state.checked = true;
  }
  if (el.isOpen?.value === true || el.hasAttribute?.('open') || el.open === true) {
    state.open = true;
  }
  const expanded = el.getAttribute?.('aria-expanded');
  if (expanded === 'true' || expanded === 'false') {
    state.expanded = expanded === 'true';
  }
  const selected = el.getAttribute?.('aria-selected');
  if (selected === 'true' || selected === 'false') {
    state.selected = selected === 'true';
  }
  return state;
}

function inferActions(el, role) {
  const actions = [];
  const tag = (el.tagName || '').toLowerCase();
  if (role === 'button' || role === 'link' || role === 'tab' || role === 'menuitem' || role === 'option') {
    actions.push('click');
  }
  if (role === 'checkbox' || role === 'switch' || role === 'radio') {
    actions.push('toggle');
  }
  if (role === 'textbox' || role === 'searchbox' || role === 'combobox') {
    actions.push('type');
  }
  if (typeof el.open === 'function' || typeof el.show === 'function' || typeof el.showModal === 'function') {
    actions.push('open');
  }
  if (typeof el.close === 'function' || typeof el.hide === 'function') {
    actions.push('close');
  }
  if (tag === 'el-accordion-item' || tag === 'el-collapsible' || typeof el.toggle === 'function') {
    if (!actions.includes('toggle')) actions.push('toggle');
  }
  return actions;
}

/**
 * Produces a structured, nested-Shadow-DOM-piercing snapshot of interactive elements
 * for AI agents, assigning deterministic `@e1`, `@e2`, ... handles usable by `act()`.
 * Also surfaces `warnings` for missing accessible names or malformed ARIA attributes.
 *
 * @param {Element | Document | ShadowRoot} [root]
 * @param {{ includeShadow?: boolean, maxNodes?: number }} [options]
 */
export function snapshot(root = typeof document !== 'undefined' ? document.body : null, options = {}) {
  const { includeShadow = true, maxNodes = 250 } = options;
  const nodes = [];
  const warnings = [];
  const refMap = new Map();
  let counter = 0;

  if (!root) return { nodes, count: 0, warnings };

  const visited = new Set();

  const walk = (node) => {
    if (!node || nodes.length >= maxNodes || visited.has(node)) return;
    visited.add(node);

    if (node.nodeType === 1) {
      if (isHiddenOrInert(node)) return;
      const tag = node.tagName.toLowerCase();
      const isCustom = tag.startsWith('el-');
      const isLeafCustom = LEAF_CUSTOM_TAGS.has(tag);
      const role = inferRole(node);
      const isInteractive =
        isCustom ||
        INTERACTIVE_NATIVE_TAGS.has(tag) ||
        (role && INTERACTIVE_ROLES.has(role));

      if (isInteractive && role) {
        const ref = `@e${++counter}`;
        refMap.set(ref, node);
        const name = getAccessibleName(node);
        const nodeWarnings = auditDeclaredSemantics(node, role, name);
        if (nodeWarnings.length > 0) warnings.push(...nodeWarnings);

        const entry = {
          ref,
          tag,
          role,
          name,
          state: readState(node),
          actions: inferActions(node, role),
        };
        if (node.hasAttribute?.('data-agent-confirm')) {
          entry.confirm = true;
          const msg = (node.getAttribute('data-agent-confirm') || '').trim();
          if (msg) entry.confirmMessage = msg;
        }
        if (nodeWarnings.length > 0) entry.warnings = nodeWarnings;
        const val = readValue(node);
        if (val !== undefined && val !== '') entry.value = val;
        nodes.push(entry);
      }

      for (const child of node.children || []) {
        walk(child);
      }

      // Pierce open Shadow DOM recursively (skipping internal chrome of leaf el-* controls)
      if (includeShadow && node.shadowRoot && !isLeafCustom) {
        for (const shadowChild of node.shadowRoot.children || []) {
          walk(shadowChild);
        }
      }
      return;
    }

    for (const child of node.children || []) {
      walk(child);
    }
  };

  walk(root);
  if (typeof root === 'object' && root !== null) {
    lastSnapshotRefs.set(root, refMap);
  }
  return { nodes, count: nodes.length, warnings };
}

function findElement(root, command) {
  if (!root || !command) return { el: null };
  if (command.ref) {
    let map = lastSnapshotRefs.get(root);
    if (!map) {
      snapshot(root);
      map = lastSnapshotRefs.get(root);
    }
    if (map?.has(command.ref)) {
      const el = map.get(command.ref);
      if (!el.isConnected) {
        return { el: null, stale: true, ref: command.ref };
      }
      return { el };
    }
    return { el: null };
  }
  if (command.selector && typeof root.querySelector === 'function') {
    const direct = root.querySelector(command.selector);
    if (direct) return { el: direct };
  }
  if (command.name || command.role) {
    const snap = snapshot(root);
    const map = lastSnapshotRefs.get(root);
    const wantedName = (command.name || '').toLowerCase();
    const matches = snap.nodes.filter((n) => {
      const roleOk = !command.role || n.role === command.role;
      const nameOk = !wantedName || n.name.toLowerCase().includes(wantedName);
      return roleOk && nameOk;
    });
    if (matches.length === 0) return { el: null };
    if (matches.length > 1 && command.index === undefined && command.strict !== false) {
      return {
        el: null,
        ambiguous: true,
        matchCount: matches.length,
        matches: matches.map((m) => m.ref),
      };
    }
    const chosen = matches[command.index ?? 0];
    return { el: chosen ? map.get(chosen.ref) : null };
  }
  return { el: null };
}

function setElementValue(el, nextVal) {
  const innerInput = el.shadowRoot?.querySelector?.('input, textarea') || (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? el : null);
  if (innerInput) {
    innerInput.value = nextVal;
    innerInput.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    innerInput.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  } else if (el.value && typeof el.value === 'object' && 'value' in el.value) {
    el.value.value = nextVal;
    el.setAttribute('value', nextVal);
  } else {
    el.setAttribute('value', nextVal);
  }
}

function captureUndo(el, action) {
  if (action === 'type' || action === 'fill') {
    const prev = readValue(el) ?? '';
    return () => setElementValue(el, prev);
  }
  if (action === 'toggle') {
    return () => {
      if (typeof el.toggle === 'function') el.toggle();
      else if (el.checked && typeof el.checked === 'object' && 'value' in el.checked) {
        el.checked.value = !el.checked.value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (typeof el.click === 'function') el.click();
    };
  }
  if (action === 'open' || action === 'close') {
    const wasOpen = readState(el).open === true;
    return () => {
      if (wasOpen) {
        if (typeof el.showModal === 'function') el.showModal();
        else if (typeof el.open === 'function') el.open();
        else if (typeof el.show === 'function') el.show();
        else el.setAttribute('open', '');
      } else {
        if (typeof el.close === 'function') el.close();
        else if (typeof el.hide === 'function') el.hide();
        else el.removeAttribute('open');
      }
    };
  }
  return null;
}

function notifyAgentAction(el, detail) {
  if (typeof CustomEvent === 'undefined' || typeof el.dispatchEvent !== 'function') return;
  el.dispatchEvent(new CustomEvent('el-agent-action', { detail: { source: 'agent', ...detail }, bubbles: true, composed: true }));
}

function buildBatchResult(total, completed, results, undoFns, blockedStep) {
  const out = { ok: completed === total, batch: true, completed, total, results };
  if (blockedStep) {
    out.blocked = true;
    if (blockedStep.confirmRequired) {
      out.confirmRequired = true;
      out.confirmMessage = blockedStep.confirmMessage;
    }
  }
  if (undoFns.length > 0) {
    out.undo = () => {
      for (let i = undoFns.length - 1; i >= 0; i--) undoFns[i]();
    };
  }
  return out;
}

async function runBatchAsync(steps, stepRunner, continueOnError) {
  const results = [];
  const undoFns = [];
  let completed = 0;
  let blockedStep = null;
  for (const step of steps) {
    const res = await stepRunner(step);
    results.push(res);
    if (res.ok) {
      completed++;
      if (typeof res.undo === 'function') undoFns.push(res.undo);
    } else {
      if (res.blocked) blockedStep = res;
      if (!continueOnError) break;
    }
  }
  return buildBatchResult(steps.length, completed, results, undoFns, blockedStep);
}

/**
 * Executes a semantic agent action (`click`, `type`, `fill`, `toggle`, `open`, `close`, `focus`, `press`)
 * or a multi-step batch (`{ steps: [...] }`) against elements identified by `ref`, `selector`, or `role`/`name`.
 * Rejects stale refs, disabled controls, ambiguous duplicate-name matches, unconfirmed `data-agent-confirm`
 * controls, and guard-blocked actions.
 *
 * @param {Element | Document | ShadowRoot} root
 * @param {{ ref?: string, selector?: string, role?: string, name?: string, index?: number, strict?: boolean, action?: string, value?: any, key?: string, steps?: Array<object>, continueOnError?: boolean }} command
 * @param {{ guard?: Function, allow?: Function, confirmed?: boolean }} [options]
 */
export function act(root, command, options = {}) {
  if (Array.isArray(command?.steps)) {
    const results = [];
    const undoFns = [];
    let completed = 0;
    let blockedStep = null;
    for (const step of command.steps) {
      const res = act(root, step, options);
      results.push(res);
      if (res.ok) {
        completed++;
        if (typeof res.undo === 'function') undoFns.push(res.undo);
      } else {
        if (res.blocked) blockedStep = res;
        if (!command.continueOnError) break;
      }
    }
    return buildBatchResult(command.steps.length, completed, results, undoFns, blockedStep);
  }

  const lookup = findElement(root, command);
  if (lookup.stale) {
    return { ok: false, stale: true, error: `Stale ref: ${lookup.ref} is no longer connected to the DOM`, command };
  }
  if (lookup.ambiguous) {
    return {
      ok: false,
      ambiguous: true,
      matchCount: lookup.matchCount,
      matches: lookup.matches,
      error: `Ambiguous target: ${lookup.matchCount} elements matched; pass ref or index`,
      command,
    };
  }
  const el = lookup.el;
  if (!el) {
    return { ok: false, error: 'Target element not found', command };
  }

  const action = String(command.action || 'click').toLowerCase();
  const tag = el.tagName.toLowerCase();

  if (isDisabled(el) && action !== 'focus') {
    return { ok: false, disabled: true, error: `Cannot perform "${action}" on disabled <${tag}>`, action, tag };
  }

  const needsConfirm = Boolean(el.hasAttribute?.('data-agent-confirm'));
  const confirmMessage = needsConfirm
    ? ((el.getAttribute('data-agent-confirm') || '').trim() || `Confirm ${action} on ${getAccessibleName(el) || tag}`)
    : null;
  const guardFn = typeof options.guard === 'function' ? options.guard : typeof options.allow === 'function' ? options.allow : null;

  if (guardFn) {
    const allowed = guardFn({ element: el, action, command, confirm: needsConfirm, confirmMessage });
    if (!allowed) {
      return {
        ok: false,
        blocked: true,
        ...(needsConfirm ? { confirmRequired: true, confirmMessage } : {}),
        error: 'Blocked by action guard',
        action,
        tag,
      };
    }
  } else if (needsConfirm && options.confirmed !== true) {
    return {
      ok: false,
      blocked: true,
      confirmRequired: true,
      confirmMessage,
      error: `Confirmation required: ${confirmMessage}`,
      action,
      tag,
    };
  }

  const undo = captureUndo(el, action);

  if (action === 'click') {
    const innerBtn = el.shadowRoot?.querySelector?.('button, a, [role="button"]');
    if (innerBtn && typeof innerBtn.click === 'function') innerBtn.click();
    else if (typeof el.click === 'function') el.click();
    notifyAgentAction(el, { action, tag });
    return { ok: true, action, tag, state: readState(el) };
  }

  if (action === 'toggle') {
    if (typeof el.toggle === 'function') {
      el.toggle();
    } else if (el.checked && typeof el.checked === 'object' && 'value' in el.checked) {
      el.checked.value = !el.checked.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (typeof el.click === 'function') {
      el.click();
    }
    notifyAgentAction(el, { action, tag });
    return { ok: true, action, tag, state: readState(el), undo };
  }

  if (action === 'type' || action === 'fill') {
    const nextVal = String(command.value ?? '');
    setElementValue(el, nextVal);
    const val = readValue(el);
    notifyAgentAction(el, { action, tag, value: val });
    return { ok: true, action, tag, value: val, state: readState(el), undo };
  }

  if (action === 'open') {
    if (typeof el.showModal === 'function') el.showModal();
    else if (typeof el.open === 'function') el.open();
    else if (typeof el.show === 'function') el.show();
    else el.setAttribute('open', '');
    notifyAgentAction(el, { action, tag });
    return { ok: true, action, tag, state: readState(el), undo };
  }

  if (action === 'close') {
    if (typeof el.close === 'function') el.close();
    else if (typeof el.hide === 'function') el.hide();
    else el.removeAttribute('open');
    notifyAgentAction(el, { action, tag });
    return { ok: true, action, tag, state: readState(el), undo };
  }

  if (action === 'focus') {
    const focusTarget = el.shadowRoot?.querySelector?.('button, input, textarea, select, [tabindex="0"]') || el;
    focusTarget.focus?.();
    return { ok: true, action, tag, state: readState(el) };
  }

  if (action === 'press') {
    const key = command.key || 'Enter';
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, composed: true }));
    notifyAgentAction(el, { action, tag, key });
    return { ok: true, action, key, tag, state: readState(el) };
  }

  return { ok: false, error: `Unsupported action: ${action}`, command };
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function buildNativeFormSchema(form) {
  const properties = {};
  const required = [];
  for (const el of Array.from(form.querySelectorAll?.('input, select, textarea') || [])) {
    const name = el.getAttribute('name');
    if (!name || UNSAFE_KEYS.has(name)) continue;
    const tag = el.tagName.toLowerCase();
    const t = (el.getAttribute('type') || '').toLowerCase();
    const prop = {
      type: tag === 'input' && t === 'checkbox' ? 'boolean' : tag === 'input' && (t === 'number' || t === 'range') ? 'number' : 'string',
    };
    const desc = el.getAttribute('toolparamdescription') || el.getAttribute('aria-label') || el.getAttribute('placeholder');
    if (desc) prop.description = desc;
    if (tag === 'select') {
      const opts = Array.from(el.querySelectorAll('option')).map((o) => o.getAttribute('value') ?? o.textContent?.trim()).filter(Boolean);
      if (opts.length) prop.enum = opts;
    }
    properties[name] = prop;
    if (el.hasAttribute('required')) required.push(name);
  }
  const schema = { type: 'object', properties };
  if (required.length) schema.required = required;
  return schema;
}

/**
 * Discovers declarative WebMCP forms (`<el-form toolname="...">` and `<form toolname="...">`)
 * inside `root` and returns structured WebMCP tool definitions with JSON Schema and `execute()`.
 *
 * @param {Element | Document | ShadowRoot} [root]
 */
export function discoverFormTools(root = typeof document !== 'undefined' ? document.body : null) {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  const tools = [];
  const seen = new Set();
  for (const form of root.querySelectorAll('el-form[toolname], form[toolname]')) {
    const name = (form.getAttribute('toolname') || '').trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const description = (form.getAttribute('tooldescription') || '').trim() || `Submit ${name} form`;
    const isElForm = form.tagName.toLowerCase() === 'el-form';
    const inputSchema = isElForm && typeof form.getToolSchema === 'function'
      ? form.getToolSchema()
      : buildNativeFormSchema(form);
    tools.push({
      name,
      description,
      inputSchema,
      element: form,
      execute: (args = {}) => {
        if (args && typeof args === 'object') {
          const controls = isElForm ? form.elements : Array.from(form.querySelectorAll('input, select, textarea'));
          for (const el of controls) {
            const field = el.getAttribute('name');
            if (!field || UNSAFE_KEYS.has(field) || !Object.prototype.hasOwnProperty.call(args, field)) continue;
            const val = args[field];
            const isCheck = el.tagName === 'INPUT' ? (el.type === 'checkbox' || el.type === 'radio') : el.checked !== undefined;
            if (isCheck) {
              const b = Boolean(val);
              if (typeof el.checked === 'object' && 'value' in el.checked) el.checked.value = b;
              else el.checked = b;
            } else if (el.value !== undefined) {
              const s = val == null ? '' : String(val);
              if (typeof el.value === 'object' && 'value' in el.value) el.value.value = s;
              else el.value = s;
              el.setAttribute('value', s);
            }
            el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
            el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
          }
        }
        const valid = isElForm
          ? (form.hasAttribute('novalidate') ? true : form.validate())
          : (typeof form.checkValidity === 'function' ? form.checkValidity() : true);
        const data = isElForm
          ? form.getFormData()
          : Object.fromEntries(
              Array.from(form.querySelectorAll('input, select, textarea'))
                .filter((el) => el.getAttribute('name') && !el.disabled && (el.type !== 'checkbox' || el.checked))
                .map((el) => [el.getAttribute('name'), el.type === 'checkbox' ? (el.value || 'on') : (el.value ?? '')])
            );
        const autoSubmit = form.hasAttribute('toolautosubmit');
        const submitted = Boolean(valid && autoSubmit);
        if (submitted) {
          if (isElForm) form.emit('form-submit', { data });
          else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }
        return { ok: valid, submitted, data };
      },
    });
  }
  return tools;
}

function runGuardedStep(root, step, guardFn, client) {
  if (!guardFn) return act(root, step);
  const lookup = findElement(root, step);
  if (!lookup.el) return act(root, step);
  const needsConfirm = Boolean(lookup.el.hasAttribute?.('data-agent-confirm'));
  const confirmMessage = needsConfirm
    ? ((lookup.el.getAttribute('data-agent-confirm') || '').trim() || `Confirm ${step.action || 'click'} on ${getAccessibleName(lookup.el) || lookup.el.tagName.toLowerCase()}`)
    : null;
  const decision = guardFn({
    element: lookup.el,
    action: String(step.action || 'click').toLowerCase(),
    command: step,
    confirm: needsConfirm,
    confirmMessage,
    client,
  });
  const finish = (ok) =>
    ok
      ? act(root, step, { confirmed: true })
      : {
          ok: false,
          blocked: true,
          ...(needsConfirm ? { confirmRequired: true, confirmMessage } : {}),
          error: 'Blocked by action guard',
          action: step.action,
          tag: lookup.el.tagName.toLowerCase(),
        };
  return decision && typeof decision.then === 'function' ? decision.then(finish) : finish(decision);
}

/**
 * Registers `elementum_snapshot`, `elementum_act` (single or batch `steps`), and (optionally)
 * declarative `<el-form toolname="...">` / `<form toolname="...">` tools with the browser's
 * W3C WebMCP `navigator.modelContext` or `document.modelContext` API, returning a cleanup handle.
 *
 * @param {Element | Document | ShadowRoot} [root]
 * @param {{ prefix?: string, includeForms?: boolean, guard?: (ctx: { element: Element, action: string, command: object, confirm: boolean, confirmMessage: string | null, client?: any }) => boolean | Promise<boolean>, allow?: (ctx: { element: Element, action: string, command: object, confirm: boolean, confirmMessage: string | null, client?: any }) => boolean | Promise<boolean>, modelContext?: any }} [options]
 */
export function registerWebMCP(root = typeof document !== 'undefined' ? document.body : null, options = {}) {
  const mc =
    options.modelContext ||
    (typeof navigator !== 'undefined' ? navigator.modelContext : null) ||
    (typeof document !== 'undefined' ? document.modelContext : null);
  if (!mc || typeof mc.registerTool !== 'function') {
    return { registered: false, tools: [], unregister: () => {} };
  }

  const prefix = options.prefix || 'elementum';
  const snapshotName = `${prefix}_snapshot`;
  const actName = `${prefix}_act`;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const regOpts = ctrl ? { signal: ctrl.signal } : undefined;
  const registeredNames = [snapshotName, actName];
  const guardFn = typeof options.guard === 'function' ? options.guard : typeof options.allow === 'function' ? options.allow : null;

  mc.registerTool({
    name: snapshotName,
    description: 'Inspect interactive Elementum Web Components across open Shadow DOM.',
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    inputSchema: { type: 'object', properties: { maxNodes: { type: 'number' } } },
    execute: (args = {}) => snapshot(root, args),
  }, regOpts);

  mc.registerTool({
    name: actName,
    description: 'Execute a semantic UI action or multi-step batch ({ steps: [...] }) on Elementum components.',
    annotations: { consequentialHint: true, untrustedContentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string' },
        role: { type: 'string' },
        name: { type: 'string' },
        index: { type: 'number' },
        selector: { type: 'string' },
        action: { type: 'string' },
        value: {},
        key: { type: 'string' },
        steps: { type: 'array', items: { type: 'object' } },
        continueOnError: { type: 'boolean' },
      },
    },
    execute: (args = {}, client = null) => {
      if (Array.isArray(args?.steps)) {
        if (!guardFn) return act(root, args);
        return runBatchAsync(args.steps, (step) => runGuardedStep(root, step, guardFn, client), args.continueOnError);
      }
      return runGuardedStep(root, args, guardFn, client);
    },
  }, regOpts);

  if (options.includeForms !== false) {
    for (const formTool of discoverFormTools(root)) {
      if (registeredNames.includes(formTool.name)) continue;
      // If using the live global navigator.modelContext, connected <el-form> already self-registers.
      const usingGlobal = !options.modelContext && formTool.element.tagName.toLowerCase() === 'el-form';
      if (usingGlobal) {
        registeredNames.push(formTool.name);
        continue;
      }
      const { element: _el, ...def } = formTool;
      mc.registerTool(def, regOpts);
      registeredNames.push(formTool.name);
    }
  }

  return {
    registered: true,
    tools: registeredNames,
    unregister: () => {
      ctrl?.abort();
      if (typeof mc.unregisterTool === 'function') {
        for (const name of registeredNames) {
          try { mc.unregisterTool(name); } catch {}
        }
      }
    },
  };
}

function promptWithAlertDialog(dialogEl, message) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      dialogEl.removeEventListener('confirm', onConfirm);
      dialogEl.removeEventListener('cancel', onCancel);
      dialogEl.removeEventListener('close', onCancel);
      resolve(ok);
    };
    const onConfirm = () => done(true);
    const onCancel = () => done(false);
    dialogEl.addEventListener('confirm', onConfirm);
    dialogEl.addEventListener('cancel', onCancel);
    dialogEl.addEventListener('close', onCancel);
    if (message) dialogEl.setAttribute('description', message);
    if (typeof dialogEl.show === 'function') dialogEl.show();
    else if (typeof dialogEl.open === 'function') dialogEl.open();
    else dialogEl.setAttribute('open', '');
  });
}

/**
 * Creates a stateful agent session with action history, one-click undo, and optional
 * built-in HITL confirmation via `<el-alert-dialog>` and undo toasts via `<el-toaster>`.
 *
 * @param {Element | Document | ShadowRoot} [root]
 * @param {{ guard?: Function, allow?: Function, onConfirm?: (ctx: object) => boolean | Promise<boolean>, confirmDialog?: Element, toaster?: any, maxHistory?: number }} [options]
 */
export function createAgentSession(root = typeof document !== 'undefined' ? document.body : null, options = {}) {
  const maxHistory = Number(options.maxHistory) > 0 ? Number(options.maxHistory) : 50;
  const entries = [];
  const baseGuard = typeof options.guard === 'function' ? options.guard : typeof options.allow === 'function' ? options.allow : null;

  const sessionGuard = async (ctx) => {
    if (baseGuard) {
      const ok = await baseGuard(ctx);
      if (!ok) return false;
    }
    if (ctx.confirm) {
      if (typeof options.onConfirm === 'function') return Boolean(await options.onConfirm(ctx));
      if (options.confirmDialog) return promptWithAlertDialog(options.confirmDialog, ctx.confirmMessage);
      return false;
    }
    return true;
  };

  const record = (label, res) => {
    if (!res.ok) return;
    entries.push({
      timestamp: Date.now(),
      label,
      canUndo: typeof res.undo === 'function',
      undo: res.undo || null,
    });
    if (entries.length > maxHistory) entries.shift();
    if (options.toaster && typeof options.toaster.show === 'function' && typeof res.undo === 'function') {
      options.toaster.show({
        title: label,
        variant: 'info',
        action: { label: 'Undo', onClick: () => session.undo() },
      });
    }
  };

  const session = {
    snapshot: (opts) => snapshot(root, opts),
    async act(command) {
      if (Array.isArray(command?.steps)) {
        const batchRes = await runBatchAsync(command.steps, (step) => runGuardedStep(root, step, sessionGuard, null), command.continueOnError);
        if (batchRes.completed > 0 && typeof batchRes.undo === 'function') {
          record(`Agent completed ${batchRes.completed} step${batchRes.completed === 1 ? '' : 's'}`, { ok: true, undo: batchRes.undo });
        }
        return batchRes;
      }

      const res = await runGuardedStep(root, command, sessionGuard, null);
      if (res.ok) {
        record(`Agent ${res.action} on <${res.tag}>`, res);
      }
      return res;
    },
    undo() {
      for (let i = entries.length - 1; i >= 0; i--) {
        const entry = entries.splice(i, 1)[0];
        if (typeof entry.undo === 'function') {
          entry.undo();
          return { ok: true, undone: entry.label };
        }
      }
      return { ok: false, error: 'Nothing to undo' };
    },
    history: () => entries.map(({ timestamp, label, canUndo }) => ({ timestamp, label, canUndo })),
    clearHistory: () => { entries.length = 0; },
    registerWebMCP: (webMcpOpts = {}) => registerWebMCP(root, { guard: sessionGuard, ...webMcpOpts }),
  };

  return session;
}
