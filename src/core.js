/**
 * Side-effect-free core entrypoint (@wcomp/elementum/core).
 * Exports reactive signals, template/CSS engine, Elementum base class,
 * reactive DOM bindings, and version metadata without registering any
 * built-in <el-*> custom elements.
 */
export {
  Signal,
  Computed,
  AsyncSignal,
  NotReadyError,
  signal,
  computed,
  effect,
  batch,
  asyncSignal,
  isSignal,
  isPending,
} from './signal.js';

export {
  CSSResult,
  TemplateResult,
  html,
  svg,
  css,
  render,
} from './template.js';

export { Elementum } from './elementum.js';
export { bindAttr, bindClass, bindText } from './dom-bind.js';
export { VERSION, version } from './version.js';
