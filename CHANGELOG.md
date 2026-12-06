# Changelog

All notable changes to `@wcomp/elementum` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.12.2] - 2026-12-05

### Fixed
- **`<el-bottom-nav-item>` link persistence & horizontal safe-area fallbacks (#39):** Kept the outer link/button element stable across reactive attribute updates (`active`, `disabled`, `badge`, `label`) by moving those bindings inside inner reactive expressions so connected `<a>` elements are never detached mid-click; added `env(safe-area-inset-left/right, 0px)` and `0px` safe-area fallbacks on `<el-bottom-nav>`.
- **`<el-tabs>` mobile horizontal scrolling & overflow containment (#40):** Constrained `:host` and `.tablist` with `max-width: 100%`, enabled smooth horizontal touch scrolling (`overflow-x: auto`, `overscroll-behavior-x: contain`, `scrollbar-width: none`, `white-space: nowrap`, `flex-shrink: 0`), fixed `.tab-indicator` `bottom: 0` clipping, and scrolled selected tabs into view on click/keyboard activation.
- **`<el-table>` accessible scroll region & keyboard-sortable column headers (#41):** Moved horizontal scroll onto `.table-scroll` (`role="region"`, `tabindex="0"`, contextual `aria-label`) for WCAG 2.2 AA `scrollable-region-focusable` compliance, and rendered native `<button type="button" class="sort-btn" part="sort-button">` controls inside sortable `<th>` cells (`Tab`, `Enter`, `Space`) with `aria-sort` preserved on `<th>`.
- **`<el-alert-dialog>` & dark-mode/FOUC polish:** Applied `visibility: hidden` to closed `<el-alert-dialog>` backdrops to keep closed dialogs out of the accessibility tree and Tab order; added instant-theme inline init and `.el-cloak` reveal across 14 docs/example pages plus `src/tokens.css`; fixed undefined surface tokens in `examples/webmcp.html` and `examples/registry.html`; wired `src/tokens.css` (`tokensCss`) into MCP token linting; and restored the 2-line zero-build CDN snippet on `index.html`.
- **Custom Elements Manifest (`custom-elements.json`) attribute parity:** Exposed `el-input` `type` (`text`, `email`, `password`, `tel`, `url`, `number`, `search`, `date`, `time`) and backfilled `128` missing `observedAttributes` across `53` components, syncing React wrappers, IDE metadata, and `Catalog Contract 7`.

## [0.12.1] - 2026-12-03

### Fixed
- **`<el-toaster>` Native Top-Layer Promotion (`src/components/el-toast.js`, #32)**: Added `popover="manual"` and automatic `showPopover()` / `hidePopover()` top-layer promotion so toasts always float above open `<el-dialog>` and `<el-drawer>` modals (with graceful fallback when Popover API is unavailable).
- **`<el-dialog>` Detached-Target Backdrop-Close Guard (`src/components/el-dialog.js`, #33)**: Guarded `#onBackdropClick` with `!e.target?.isConnected || e.target !== dlg` so multi-step wizards that synchronously replace inner dialog DOM on click never close unexpectedly.
- **Form Control `.value` & `.checked` Property Setters (`src/components/el-input.js`, `el-textarea.js`, `el-select.js`, `el-switch.js`, `el-checkbox.js`, #34)**: Exposed reflected `.value` and `.checked` JS property setters synced with internal signals, attributes, inner native controls, and FACE `setFormValue()` without breaking existing `.value.value` / `.checked.value` signal access.
- **`elementum check` Imperative `createElement('el-*')` Scanning (`bin/elementum.js`, #35)**: Added static scanning for `document.createElement('el-*')` and chained `setAttribute` / `toggleAttribute` calls in `.js` / `.ts` files.

### Added
- **`<el-kbd>` `hide-on-touch` & OS-Adaptive `mod` Key (`src/components/el-kbd.js`, #38)**: Added `hide-on-touch` boolean attribute (`@media (pointer: coarse) { display: none }`) and `mod` keyword rendering `⌘` on Apple platforms and `Ctrl` elsewhere.

## [0.12.0] - 2026-12-03

### Added
- **Batch Agent Runtime, `data-agent-confirm` HITL & Undo Sessions (`src/agent/index.js`)**:
  - Added multi-step batch `act(root, { steps: [...] })` execution with reverse-order `undo()` rollback and `el-agent-action` (`detail.source === 'agent'`) notifications.
  - Added declarative `data-agent-confirm` gating on any interactive element (surfaced in `snapshot()`, blocked automatically unless confirmed via `guard`/`allow` or `confirmed: true`).
  - Added `createAgentSession(root, { confirmDialog, toaster })` with action history, 1-click `undo()`, built-in `<el-alert-dialog>` HITL approval wiring, and `<el-toaster>` undo notifications.
  - Upgraded `registerWebMCP()` with `document.modelContext` fallback alongside `navigator.modelContext`, `untrustedContentHint` / `consequentialHint` tool annotations, and batch `steps` schema support.
- **Interactive "Watch an Agent Run It" Demo (`examples/agent-demo.html`) & 1-Prompt Agent Setup (`index.html`)**: Added a live zero-build Workspace Console demonstrating 7 UI actions in 2 tool calls, `<el-alert-dialog>` Approve/Decline HITL confirmation, and 1-click Undo, plus a copyable 1-prompt agent setup bar on `index.html`.
- **Reproducible Agent-Operation Runtime Benchmark (`benchmarks/agent-runtime/`, `npm run bench:runtime`)**: Measures **86% fewer tool calls** (`14 → 2`) and **86% fewer serialized tokens** (`~2,949 → ~422`) vs. per-step DOM clicking, with zero external API keys required.
- **Undefined `--el-*` Design Token Linter (`mcp/core.js`, `npx @wcomp/elementum check`)**: Flags undefined `var(--el-...)` tokens (e.g. `--el-surface-canvas`) with closest-token suggestions while remaining 100% pure-JS / Vercel Edge compatible.
- **`<el-slider>` Bounds, Value Readout & Floating Thumb Tooltip (`src/components/el-slider.js`)**: Shows `min`, current `value`, and `max` below the track by default with optional `unit`, `hide-value`, `hide-bounds`, and a floating thumb tooltip pill on hover/drag/focus.

### Fixed
- **Universal FOUC Prevention with Zero DSD CLS (`src/tokens.css`)**: Replaced the partial 29-component `:not(:defined)` whitelist with DSD-gated `:root:not([data-dsd]) :not(:defined)` + `:root:not([data-dsd]) el-navbar:not(:defined)` so all 115 custom elements hide before upgrade without causing Declarative Shadow DOM hydration layout shift (`CLS = 0`).
- **Dark-Mode Danger Text Contrast (`examples/catalog-data.js`)**: Switched `<el-dropdown>` danger action text from fill token `--el-color-danger` to accessible text token `--el-color-danger-text`.

## [0.11.0] - 2026-12-02

### Added
- **Opt-In `<el-table>` Row Virtualization & Loading Skeleton (`src/components/el-table.js`)**: Added `virtual` and `row-height` attributes rendering only visible rows + 5-row overscan with sticky headers, keyboard-focusable scroll container (`tabindex="0"`), `aria-rowcount`/`aria-rowindex`, `aria-sort` on sortable headers, built-in `loading` skeleton rows (`aria-busy="true"`), and a shadow-scoped `aria-live="polite"` region announcing sort and filter updates. Verified 10,000 rows rendering in `< 150ms` with `< 40` DOM rows and zero WCAG 2.2 AA violations.
- **`<el-calendar>` & `<el-datepicker>` `min`/`max` Date Clamping & Keyboard Polish (`src/components/el-calendar.js`, `src/components/el-datepicker.js`)**: Added `min`/`max` ISO date attributes, disabled out-of-range days (skipped during arrow-key grid navigation), direct typed ISO/US date entry (`#parseTypedDate`), `ElementInternals` `rangeUnderflow`/`rangeOverflow` validation, and `ArrowDown` input-to-calendar focus (`focusActiveDay()`).
- **`<el-dropdown>` Roving Focus & `<el-select>` Multi-Char Typeahead (`src/components/el-dropdown.js`, `src/components/el-select.js`)**: Wired `createRovingFocus` (`ArrowUp`/`ArrowDown`/`Home`/`End` + typeahead) and `Escape` trigger focus restoration into `<el-dropdown>`, and added 500ms-buffered multi-character type-to-select, `aria-activedescendant`, and polite live announcements to `<el-select>`.
- **Shared Reference-Counted Scroll Lock (`src/behaviors/index.js`, `src/components/el-dialog.js`, `src/components/el-drawer.js`)**: Added idempotent `acquireScrollLock(owner)`, `releaseScrollLock(owner)`, and `getScrollLockCount()` so closing an inner drawer/dialog never unlocks body scroll while an outer modal remains open.
- **`<el-autocomplete>` Error + Retry Banner & Race Guard (`src/components/el-autocomplete.js`)**: Added `error` signal, `retry()`, accessible `role="alert"` error banner with inline Retry button, and monotonic request-sequence + `AbortController` protection against out-of-order responses.
- **`<el-command>` Nested Sub-Page Stack (`src/components/el-command.js`)**: Added `pages` signal, `currentPage`, `pushPage(id)`, `popPage()`, `pagechange` event, `data-page` filtering, `.page-crumb` back button, and `Backspace`/`Escape` sub-page popping.
- **`<el-tree-view>` First-Letter Typeahead & Async Lazy-Load (`src/components/el-tree-view.js`)**: Added first-letter typeahead across visible nodes and `lazy`/`loading` attributes emitting `lazyload` (`{ item, done }`) with `aria-busy="true"`.
- **Formal Gate & Signal Flush Hardening (`src/signal.js`, `tools/verify-formal-invariants.js`, `.github/CODEOWNERS`)**: Collected multiple throwing subscribers in `batch()` into `AggregateError`, enforced `MIN_TOTAL_STATES = 6162` in formal verification, and protected CI gates under `.github/CODEOWNERS`.
- **Expanded Manual AT Sign-Off Checklist (`docs/accessibility-audit.md`)**: Updated pre-`1.0.0` VoiceOver/NVDA, CJK IME, and iOS Safari verification matrix for all 12 complex widgets.

### Fixed
- **CJK IME Composition Guard (`el-autocomplete.js`, `el-command.js`, `el-datepicker.js`, `el-prompt-input.js`)**: Guarded `keydown` handlers with `e.isComposing || e.keyCode === 229` so committing Chinese/Japanese/Korean IME candidates with `Enter` never triggers premature selection or form submission.
- **Nested Overlay `Escape` & Child `close` Bubbling in `<el-dialog>` (`el-dialog.js`, `el-dropdown.js`, `el-popover.js`)**: Guarded `#onDialogClose` and `#onDialogCancel` by `e.target === this.#getNativeDialog()` and coordinated capture-phase `Escape` with `markEscapeConsumed()` / `consumePendingEscape()` so closing a nested `<el-dropdown>` or `<el-popover>` never closes the parent `<el-dialog>`.

## [0.10.2] - 2026-12-01

### Added
- **Progressive Disclosure, Thumb-Navigation Cap & Concise CTA Checks (`mcp/core.js`, `bin/elementum.js`)**: Added deterministic lint warnings in `lint_accessibility` and `npx @wcomp/elementum check` for `<el-bottom-nav>` with `> 5` destinations (`UI Craft (Thumb Navigation)`), `<el-tabs>` with `> 7` tabs (`UI Craft (Progressive Disclosure)`), and verbose (`> 6` words) or vague (`Click here`) button labels when a `DESIGN.md` brief is active (`DESIGN.md Contract (Concise CTA)`).
- **Unhappy-Path & Thumb-Zone Guidance (`mcp/prompts.js`, `skills/elementum-ui/SKILL.md`, `skills/elementum-mobile/SKILL.md`)**: Updated `build_screen` prompt and Elementum skills to require loading (`<el-skeleton>`), empty (`<el-empty-state>`), error + retry (`<el-alert variant="danger">`), and partial-data fallbacks, plus thumb-zone mobile ergonomics (`<el-bottom-nav>` + bottom `<el-drawer>`).

### Fixed
- **Mobile OS SMS OTP Autofill (`src/components/el-otp-input.js`)**: Added `autocomplete="one-time-code"` and full-length `maxlength` on the first OTP cell and distributed multi-character `input` autofill values across all cells so iOS Safari and Android Chrome SMS autofill populates every digit and fires `complete`.

## [0.10.1] - 2026-12-01

### Added
- **Side-Effect-Free `./signal` & `./core` Subpath Exports (`package.json`, `src/core.js`, `src/signal.d.ts`, `src/core.d.ts`)**: Exported `@wcomp/elementum/signal` (`signal`, `computed`, `effect`, `batch`, `asyncSignal`) and `@wcomp/elementum/core` (signals + `html`, `css`, `Elementum`, `bindAttr`, `bindClass`, `bindText`, `version`) without registering built-in custom elements, enabling ~80–85% smaller bundles when paired with granular `@wcomp/elementum/components/*.js` imports (#30).
- **Installed Tarball CLI & MCP Smoke Gate (`tools/verify-consumer.js`)**: Verified `elementum check --json`, `size-budget.json` packaging, and `@wcomp/elementum/signal` / `@wcomp/elementum/core` ESM + strict TypeScript resolution directly from the packed `.tgz` artifact (#29, #30).

### Fixed
- **CLI `check` & MCP Server Tarball Packaging (`package.json`, `mcp/server.js`)**: Included `size-budget.json` in `package.json`'s `"files"` array and added a safe fallback in `mcp/server.js` so `npx @wcomp/elementum check` and `elementum-mcp` never fail with `ENOENT` in published installs (#29).

## [0.10.0] - 2026-12-01

### Added
- **DESIGN.md Contract Validation in CLI & MCP (`mcp/core.js`, `bin/elementum.js`)**: Added optional `designMd` validation to MCP `lint_accessibility` / `validate_accessibility` and automatic `DESIGN.md` detection (plus `--design=<path>` / `--no-design` flags) in `npx @wcomp/elementum check`. Flags `--el-color-primary`, `--el-radius-md`, and `--el-font-sans` override drift, multiple `variant="primary"` CTAs per view, placeholder copy, and unrequested purple gradients (#28).
- **Stateful Component Pointer & Keyboard E2E Suite (`e2e/state-transitions.spec.js`)**: Added real-browser pointer and keyboard state-transition assertions across 14 stateful controls (`el-checkbox-card`, `el-radio-group`, `el-radio-card-group`, `el-rating`, `el-otp-input`, `el-toggle-group`, `el-segmented-control`, `el-number-field`, `el-slider`, `el-pagination`, `el-reasoning-card`, `el-sources`, `el-streaming-text`, `el-popover`, `el-bottom-nav`) (#19).
- **Authoritative Component & Entrypoint Count Gate (`tools/check-release-sync.js`)**: Derived `componentCount` (`115`) from `custom-elements.json` and `budgetCount` (`91`) from `size-budget.json` to block public documentation drift in CI.
- **4-Protocol Agent Architecture in Showcase (`showcase.html`)**: Promoted WebMCP alongside MCP, A2UI, and AG-UI in Chapter 2 with direct Playground and docs links.

### Changed & Fixed
- **API Surface Consistency Pass across all 115 Components (`custom-elements.json`, `src/react/index.d.ts`, `mcp/component-metadata.json`, `tools/audit-api-surface.js`)**: Normalized 12 canonical boolean attributes from `string` to `boolean`, tightened `variant`/`size`/`orientation` unions on `el-badge`, `el-callout`, `el-insight-card`, and `el-data-list`, declared `name` across all 16 value-bearing FACE controls, and enforced all rules in `npm run audit:api` (#18).
- **`<el-otp-input>` `complete` Event Fix (`src/components/el-otp-input.js`)**: Fixed `complete` event condition (`arr.every(Boolean)` instead of always-false `!this.value.value.includes('')`) caught by the new state-transition E2E suite.
- **`elementum-motion` Skill (`skills/elementum-motion/SKILL.md`)**: Enforced intentional still-frame `prefers-reduced-motion: reduce` parity and single motion language per view (#27).

## [0.9.0] - 2026-11-28

### Added
- **Composable Mobile Navigation (`<el-bottom-nav>`, `<el-bottom-nav-item>`, 115 Production Verified Components)**: Added mobile-first bottom tab navigation with `env(safe-area-inset-bottom)` padding, `aria-current="page"` state, automatic `99+` badge capping, safe `href` sanitization, and roving arrow-key navigation (#10).
- **Responsive Foldable Drawer (`<el-drawer inline-at="..." mode="auto">`)**: Added responsive inline side-pane mode via `matchMedia` (`(min-width: ...)` and `(horizontal-viewport-segments: 2)`) with `modechange` events and automatic scroll-lock release (#9).
- **Touch-Aware Popover Quick-Peek (`<el-popover trigger="hover long-press">`)**: Added fine-pointer desktop hover and 380ms touch/stylus long-press with `> 10px` movement scroll cancellation (#11).
- **Reactive DOM Binding Helpers (`bindAttr`, `bindClass`, `bindText`)**: Exported zero-dependency, tree-shakable reactive DOM binding helpers with cleanup functions and `AbortSignal` support (`src/dom-bind.js`) (#13).
- **Opt-In Mobile Haptic Feedback (`triggerHaptic`, `haptic` attribute)**: Added coarse-pointer, reduced-motion-safe `navigator.vibrate(10)` support on `<el-button>`, `<el-switch>`, and `<el-segmented-control>` (#14).
- **Runtime Version Exposure (`elementum.version`, `Elementum.version`, `version` / `VERSION`)**: Exposed a frozen `globalThis.elementum.version` global, static `Elementum.version`, and ESM `version`/`VERSION` exports backed by `src/version.js` and `npm run check:release`.
- **Executable WCAG 2.2 AA Contrast Gate & Expanded CLI/MCP Checks (`tools/check-contrast.js`, `mcp/core.js`, `bin/elementum.js`)**: Added `npm run check:contrast` (38 light/dark pairs `>= 4.5:1` + zero solid-fill foreground leaks) wired into GitHub Actions CI, plus deterministic CLI/MCP warnings for `scale(0)`, layout-property transitions, bare `100vh`, `e.detail.value` on `<el-switch>`/`<el-checkbox>`, `dialog.open = true`, and small-app barrel imports (#17). Also added `starters/angular` to `tools/verify-starters.js` and CI.

### Fixed
- **Scoped `:defined` Mount Animation (`src/tokens.css`)**: Wrapped `:defined` fade animation inside `:where(:root:not([data-dsd]) :defined:is(el-...))` (specificity `(0, 0, 0)`) so consumer `@keyframes` on standard HTML/SVG elements are never overridden (#4).
- **Single-Line `<el-separator>` (`src/components/el-separator.js`)**: Kept `:host` as a transparent layout wrapper so only `.separator` renders the 1px rule (#5).
- **Themeable Button/Switch Contrast & Focus Tokens (`src/tokens.css`, `el-button.js`, `el-switch.js`)**: Added `--el-color-primary-contrast`, `--el-color-danger-contrast`, and `--el-focus-ring` tokens (#6).
- **Layered Token Overrides (`src/tokens.css`)**: Wrapped default light/dark token blocks and dark `::part(button)` overrides inside `@layer elementum.tokens` for predictable consumer theming (#7).
- **Mobile Hover Hygiene (`src/components/el-button.js`, `src/tokens.css`)**: Gated `:hover` rules inside `@media (hover: hover) and (pointer: fine)` while preserving `:active` touch feedback (#8).
- **Bidirectional Form Property Reflection (`src/elementum.js`, form controls)**: Reflected `.checked`, `.value`, and `.disabled` bidirectionally while snapshotting `defaultChecked`/`defaultValue` on first connect so `formReset()` restores initial markup values (#12).
- **AI Agent Docs (`llms.txt`, `llms-full.txt`, `docs/agent-rules-snippet.md`)**: Documented granular `@wcomp/elementum/components/*.js` imports (#15) and clarified `e.detail?.checked` vs `e.detail?.value` (#16).

## [0.8.8] - 2026-11-26

### Added
- **W3C WebMCP Declarative Forms & Imperative Spec Parity (`src/components/el-form.js`, `src/agent/index.js`, `examples/webmcp.html`)**: Added `toolname`, `tooldescription`, `toolautosubmit`, and `getToolSchema()` to `<el-form>` (auto-registering typed JSON Schema tools on `navigator.modelContext` with `AbortSignal` cleanup and prototype-pollution guards), `discoverFormTools(root)`, `annotations: { readOnlyHint: true }` on `elementum_snapshot`, async `client.requestUserInteraction()` guard support in `registerWebMCP()`, and an interactive WebMCP Playground.
- **Angular 19+ Standalone Support (`starters/angular/`, `bin/elementum.js`, `mcp/core.js`, `docs/framework-integration.md`)**: Added standalone Angular 19 starter (`CUSTOM_ELEMENTS_SCHEMA`, `ngDefaultControl`, WebMCP `<el-form>`, live demo at `https://elementum-angular.vercel.app`), `@angular/core` auto-detection in `npx @wcomp/elementum init`, and `angular` support in MCP `get_setup`, `get_bundle_plan`, and completions.
- **Deterministic UI Anti-Slop Checks & Theme Studio `DESIGN.md` Export (`mcp/core.js`, `examples/registry.html`, `docs/agent-craft-guide.md`)**: Added deterministic craft warnings (`transition: all`, hardcoded inline hex colors, nested `<el-card>`, invalid `:host-context()` chains) to `lint_accessibility` / `npx @wcomp/elementum check`, plus one-click `Copy DESIGN.md` export in Theme Studio.

### Fixed
- **Full Light & Dark Mode WCAG 2.2 AA Contrast Calibration (`src/tokens.css`, 13 components)**: Fixed dark-mode ghost button visibility (`2.18:1` → `8.11:1–9.84:1`) and switched all 13 components using solid-fill tokens as foreground text/icons (`el-button`, `el-chip`, `el-field`, `el-accordion`, `el-autocomplete`, `el-command`, `el-menubar`, `el-number-field`, `el-table`, `el-toast`, `el-toggle`, `el-spinner`, `el-usage-ring`) to semantic `--el-color-*-text` tokens. Calibrated light-mode `--el-color-success` (`#15803d`, `5.02:1`), `--el-text-muted` (`#5c6370`, `5.36:1`), and added `--el-color-info-text`.
- **Unified Site Header & Sharpened Homepage (`index.html`, `docs.html`, `showcase.html`, `examples/*.html`)**: Standardized the 9-link `<el-navbar>` across all pages, added a dedicated `#webmcp` docs section, and updated the homepage hero.

## [0.8.7] - 2026-11-24

### Added
- **4 Motion & Data-Viz Components (113 Total)**: Added `<el-shimmer-text>`, `<el-hold-button>`, `<el-usage-ring>`, and `<el-activity-grid>`, synced across CEM, TypeScript definitions, React wrappers, MCP metadata, and catalog/registry demos.
- **Headless Motion Primitives (`@wcomp/elementum/behaviors`, `src/behaviors/motion.js`)**: Extracted `createSpringEasing()`, `createFlipBehavior()`, `createInViewBehavior()`, and `createPointerTracker()`, and added sliding indicator pills on `<el-tabs>` and `<el-segmented-control>`.
- **Dynamic 113-Component Registry (`examples/registry.html`)**: Rebuilt `#registry-catalog-grid` and `#registry-catalog-filters` to render all 113 components dynamically from `examples/catalog-data.js`.
- **Shared Attribute Helpers & Modular MCP (`src/elementum.js`, `mcp/resources.js`, `mcp/prompts.js`)**: Added `boolAttr()` and `numAttr()` helpers on `Elementum`, and split pure-JS MCP resources and prompts into dedicated Edge-compatible modules.

### Fixed & Hardened
- **Cross-Browser Dark-Mode Parity (Zero `:host-context()`)**: Migrated all 109 `:host-context(...)` rules across 38 component stylesheets to semantic `--el-*` custom properties and host attributes (verified 0/113 dark-mode WCAG 2.2 AA contrast violations).
- **Edge/SSR Security & Component Lifecycle**: Hardened Edge/SSR headers, Origin/CSRF guards, timer/effect cleanup (`el-command`, `el-data-list`, `el-drawer`, `el-meter`, `el-tabs`, `el-segmented-control`, `el-toast`), reduced-motion media guards, and `<el-separator>` full-width horizontal sizing inside flex containers.

## [0.8.6] - 2026-11-24

### Added
- **AG-UI Run/Surface Isolation & Patch Allowlist (`src/ag-ui.js`)**: `createAgUiStore(initialState, options)` now enforces stale `runId` and `surfaceId` rejection, optional `strictRunId`, `allowedPaths` RFC 6902 JSON Pointer prefix filtering, `rejectedEvents`, `setSurface()`, and `resetRun()`.
- **Reactive `<el-table filter>` & Safe Match Highlighting (`src/components/el-table.js`)**: Added case-insensitive row filtering, safe DOM-node `<mark part="highlight">` substring highlighting, `highlight-only` mode for server-filtered datasets, and an empty state.
- **Owning Form & `HTMLFormElement` Parity (`src/elementum.js`, `src/components/el-form.js`)**: Added `el.form` getter on `Elementum`, base FACE `formResetCallback()` / `formDisabledCallback()` fallbacks across all 17 controls, and `ElForm` parity (`form`, `elements`, `toFormData()`, `checkValidity()`, `reportValidity()`, `requestSubmit()`).
- **Exhaustive Formal Invariant Verifier & API Surface Audit (`npm run verify:formal`, `npm run audit:api`)**: Added 6-invariant verifier (6,162 states/topologies across `signal.js`, `a2ui.js`, `ag-ui.js`, and `el-toast.js`) and automated 109-component API consistency audit in CI.
- **Events & Authoring Guides (`docs/events.md`, `docs/authoring-components.md`)**: Added dedicated guides for custom event handling and authoring accessible Web Components with `@wcomp/elementum/behaviors`.

### Fixed
- **Dark-Mode Shadow DOM & WCAG 2.2 AA Contrast (0/109 violations)**: Fixed 131 dead `:root[data-theme="dark"]` Shadow DOM selectors across 33 components, calibrated dark-mode tokens and semantic foreground text tokens (`--el-color-primary-text`, etc.), and added `e2e/dark-mode-contrast.spec.js`.
- **Signal Runtime Edge Cases (`src/signal.js`)**: Fixed `batch()` fault isolation so a throwing subscriber never drops sibling notifications, and prevented `AsyncSignal` self-subscription loops when reading own state synchronously inside a fetcher.
- **React 19 Boolean Props (`src/react/runtime.js`)**: Synced boolean props via `setAttribute`/`removeAttribute` in `useIsomorphicLayoutEffect` so React 19 does not assign falsy empty strings to boolean Custom Element properties.
- **WAI-ARIA Keyboard Navigation (`src/components/el-tree-view.js`, `src/components/el-calendar.js`)**: Added arrow-key navigation and `:focus-visible` rings to tree items and calendar day grids.

## [0.8.5] — 2026-11-23 ("A2UI Live Validator & CodePen Export, APG Keyboard E2E, Multi-Arm Benchmark Runner & Toast Stacking Fix")

### Added
- **A2UI Live Schema/Security Validator & CodePen Export (`examples/a2ui.html`)**: Added an editable JSON/JSONL composer with real-time `DEFAULT_A2UI_CATALOG` & security rule validation badge (`✔ Valid A2UI` / `🛡 Security Rule(s) Triggered`), **Copy Standalone HTML 📋**, and 1-click **Open Surface in CodePen ↗**.
- **WAI-ARIA APG Keyboard-Only State Machine Suite (`e2e/a11y-keyboard-apg.spec.js`, `docs/accessibility-audit.md`)**: Added real-browser keyboard state-machine E2E coverage across all 10 high-complexity composite widgets (`el-dialog`, `el-alert-dialog`, `el-drawer`, `el-tabs`, `el-command`, `el-autocomplete`, `el-calendar`, `el-table`, `el-tree-view`, `el-navigation-menu`).
- **Multi-Arm AI-Agent Benchmark Matrix Runner (`benchmarks/agent-eval/run-matrix.js`, `npm run bench:agents`)**: Added automated matrix runner scoring all submissions and computing aggregate mean severe WCAG and mobile overflow deltas.
- **Framework Demo Generator (`npx @wcomp/elementum init --example`) & Homepage 48s Walkthrough (`bin/elementum.js`, `index.html`)**: Added `--example` flag generating `src/ElementumDemo.tsx` / `.vue` / `.svelte`, platform-aware next-step terminal hints, and an interactive 4-step **48-Second Onboarding Walkthrough** + **Open Starter in CodePen ↗** on `index.html`.
- **Expanded Interactive Catalog E2E (`e2e/catalog-sweep.spec.js`, `examples/catalog-data.js`)**: Verified click interactions across `el-tabs`, `el-accordion`, `el-switch`, `el-dropdown`, `el-dialog`, `el-drawer`, `el-toast`, `el-toaster`, and `el-number-flow`, plus `.variation-preview` bounding-box checks across all 109 components.

### Fixed
- **`<el-toaster>` Duplicate Deck Coordination & Hover Stack Order (`src/components/el-toast.js`)**: Coordinated multiple mounted `<el-toaster>` instances so only the active toaster renders the fixed viewport stack, preserved newest-first card order on hover/expand, wired the `expand` boolean attribute, and added `toast.clear()`.
- **`<el-drawer>` Child Button Click Handling (`src/components/el-drawer.js`)**: Prevented premature `setPointerCapture` on `pointerdown` from swallowing clicks on child `<el-button>` elements inside `<el-drawer>`.

## [0.8.4] — 2026-11-23 ("Vanilla Starter Dark Theme Canvas, Toast Wiring & ElToaster Instance Methods")

### Fixed
- **Vanilla Starter `index.html` Dark Mode & Toast Wiring (`bin/elementum.js`)**: Updated generated `index.html` `body` background to `var(--el-step-1, var(--el-surface-base))` and `elementum-tokens.css` to `--el-color-primary` so toggling `<el-theme-switch>` smoothly switches the entire page canvas between light and dark themes; wired `Trigger Toast` and modal `Create` buttons to `toast.info()` / `toast.success()` reading `<el-input>` signal `.value.value`.
- **`<el-toaster>` Instance Convenience Methods (`src/components/el-toast.js`)**: Added `.show()`, `.success()`, `.error()`, `.warning()`, `.info()`, and `.clear()` instance methods on `ElToaster` (delegating to the `toast` manager) and accepted `opts.title` as a fallback for `opts.message`.

## [0.8.3] — 2026-11-23 ("Windows PowerShell & Symlink CLI Fix + Starter index.html for Vanilla Projects")

### Fixed
- **Windows & Symlink `npx @wcomp/elementum init` / `check` Execution (`bin/elementum.js`, `mcp/server.js`)**: Replaced `new URL(import.meta.url).pathname` (which prefixes `/C:/` on Windows and fails `path.resolve` comparison against `process.argv[1]`) with `fileURLToPath(import.meta.url)` + `fs.realpathSync` symlink resolution so `npx @wcomp/elementum init` and `npx @wcomp/elementum check` execute reliably on Windows PowerShell/CMD, macOS, and Linux.
- **Vanilla Project Starter `index.html` (`bin/elementum.js`)**: When `npx @wcomp/elementum init` detects a `vanilla` project without an existing `index.html`, it now generates a ready-to-open `index.html` starter app alongside `.mcp.json`, `.cursor/mcp.json`, `elementum.rules.md`, and `elementum-tokens.css`.

## [0.8.2] — 2026-11-23 ("A2UI Security Boundaries, Multi-Format MCP Snippets, CLI Linter & IDE Autocomplete")

### Added
- **Explicit A2UI Security Boundary (`@wcomp/elementum/a2ui`, `docs/a2ui.md`)**: Added configurable `maxDepth` (default `32`), `maxComponents` (default `500`), and `maxStringLength` (default `65,536`) resource caps (`A2UI_SECURITY_DEFAULTS`), reactive URL scheme verification inside signal `effect()`s (`href`, `src`, `action`, `formaction`, `poster`, `xlink:href`), dangerous DOM sink/prototype stripping (`innerHTML`, `outerHTML`, `srcdoc`, `__proto__`), and `allowedTypes` option alias.
- **MCP `validate_a2ui_messages` & Multi-Format `generate_snippet` (`mcp/core.js`)**: Expanded the MCP server to 11 tools with declarative A2UI v0.8/v0.9 JSON validation (checking catalog allowlists, missing root/child IDs, cycles, and unsafe URLs) and `format: 'html' | 'react' | 'vue' | 'a2ui'` snippet generation.
- **Local CI / Pre-Commit Linter (`npx @wcomp/elementum check`)**: Added `elementum check [paths...] [--json]` in `bin/elementum.js` to scan `.html`, `.jsx`, `.tsx`, `.vue`, and `.svelte` files against `validate_component_usage` and `lint_accessibility`.
- **Single-File Context & IDE Autocomplete (`llms-full.txt`, `vscode.html-custom-data.json`, `src/ide-types.d.ts`)**: Added `npm run docs:ide` (`tools/generate-ide-and-llms.js`) generating `llms-full.txt`, VS Code HTML Custom Data (`contributes.html.customData`), and global Vue 3 (`GlobalComponents`) + Svelte (`svelteHTML.IntrinsicElements`) tag declarations.
- **Declarative `<el-dialog>` Property Setter & Catalog CodePen Launcher**: Added `dialog.open = true | false` getter/setter on `ElDialog` (`src/components/el-dialog.js`) and 1-click **Open in CodePen ↗** to `examples/index.html`.
- **Benchmark Provenance & Scope Qualifications (`benchmarks/agent-eval/RESULTS.md`)**: Documented tested model ID, temperature, single-pass turn budget, scoring runtime versions, raw output links, and explicit experimental scope limitations.

### Fixed
- **Release Version Sync Gate (`tools/check-release-sync.js`, `showcase.html`, `docs/stability-and-1.0.md`)**: Extended `npm run check:release` to verify topmost `CHANGELOG.md` entry, `showcase.html` audit/evaluator card version references, and `docs/stability-and-1.0.md` evaluator headings.

## [0.8.1] — 2026-11-22 ("Vite/Rollup sideEffects Fix, Scoped Dark Mode & Showcase Polish")

### Fixed
- **Vite / Rollup Custom Element Tree-Shaking (`package.json`)**: Added `./src/index.js` and `./src/react/index.js` to `"sideEffects"` alongside `./src/components/*.js` and `./src/tokens.css`, ensuring Vite/Rollup bundlers never drop custom element registration when importing `@wcomp/elementum` or `@wcomp/elementum/react`.
- **Scoped Dark Mode (`src/tokens.css`)**: Added `[data-theme="dark"]` alongside `:root[data-theme="dark"]` so scoped dark-mode containers receive full dark surface and text tokens.
- **Button Height Normalization (`src/components/el-button.js`)**: Added consistent `line-height: 1.2` and `min-height` across `sm`/`md`/`lg` variants so sibling buttons with icons or Unicode arrows align pixel-for-pixel.
- **Switch Track Collapse (`src/components/el-switch.js`)**: Added `flex-shrink: 0` to `.track` so switch pills never squish in narrow flex layouts.

## [0.8.0] — 2026-11-22 ("A2UI Renderer, 100/100 Edge MCP, 109/109 Production Verified & Init CLI")

### Added
- **Declarative A2UI Renderer (`@wcomp/elementum/a2ui`)**: Zero-dependency A2UI JSON surface renderer (`createA2UiSurface`) with strict locked-catalog allowlist, two-way micro-signal data model bindings, action dispatching, TypeScript definitions (`src/a2ui.d.ts`), unit tests (`test/a2ui.test.js`), and interactive playground with progressive JSONL agent stream simulation (`examples/a2ui.html`).
- **Zero-Dep Project Setup CLI (`npx @wcomp/elementum init`)**: Added `bin/elementum.js` (with `test/init-cli.test.js`) that auto-detects Next.js, React, Vue, Svelte, Vite, or Vanilla projects, writes `.mcp.json` and `.cursor/mcp.json`, and drops in `elementum.rules.md` + starter `elementum-tokens.css`.
- **100/100 Vercel Edge MCP Server (`mcp/core.js`, `mcp/edge.js`, `api/mcp.js`)**: Extracted pure-JS MCP core with zero Node built-ins, `2025-03-26` / `2025-06-18` protocol negotiation, JSON-RPC batching, structured `isError` responses, and `mcp/component-metadata.json`.
- **109 / 109 Production Verified & Hard-8 Stress Suite (`e2e/hard-8-stress.spec.js`, `AUDITS.md`, `QUALITY.md`)**: Reached 100% Production Verified coverage across all 109 components, plus dedicated stress tests for 1,200-row `<el-table>`, nested `<el-dialog>`, and RTL mobile touch viewports.
- **Auto-Generated Styling Reference & Developer Guides**: Added `npm run docs:styling` (`docs/styling-reference.md`), 1-page Tailwind CSS guide (`docs/tailwind-guide.md`), drop-in agent rules (`docs/agent-rules-snippet.md`), `shadcn/ui` migration table (`docs/migration-guide.md`), `llms.txt`, and `AGENTS.md`.
- **Catalog Framework Tabs & Theme Studio Upgrades**: Added live **HTML / React / Vue 3 / A2UI JSON** copy tabs to `examples/index.html`, and upgraded Theme Studio (`examples/registry.html#theme-studio`) with Font Family selector, live Light/Dark preview, and `tokens.css` / `tokens.dtcg.json` file downloads.
- **4-Arm AI-Agent UI Benchmark (`benchmarks/agent-eval/`)**: Added reproducible Playwright + `axe-core` + MCP scoring harness (`score.js`) and published 4-arm comparison results in `benchmarks/agent-eval/RESULTS.md`.

### Changed
- **Tree-Shaking `sideEffects` (`package.json`)**: Scoped `"sideEffects"` strictly to `["./src/components/*.js", "./src/tokens.css"]` for optimal bundler tree-shaking.
- **150x+ `<el-table>` Render Speedup (`src/components/el-table.js`, `src/template.js`)**: Added `DocumentFragment` fast-path rendering in `NodePart` and `el-table`, reducing 1,200-row render time from ~16s to < 1s.

### Fixed
- **Duplicate Composed `InputEvent` (`src/components/el-input.js`, `src/components/el-textarea.js`)**: Added `e.stopPropagation()` before emitting custom `input`/`change` events so React/Vue/Vanilla listeners always receive `e.detail.value`.
- **`<el-dialog>` Escape `data-state` Sync (`src/components/el-dialog.js`)**: Synced `data-state="closed"` and removed `open` attribute when native `<dialog>` closes via Escape.
- **WCAG 2.2 AA Fixes**: Darkened `<el-badge variant="success">` for WebKit contrast (`6.97:1`), darkened `<el-autocomplete>` `.match-highlight` contrast (`5.3+:1`), and added `?inert` to closed `<el-dropdown>` panels to eliminate `aria-hidden-focus`.
- **A2UI & AG-UI Interactive Demo Polish**: Fixed `<el-chip>` click/toggle race in `src/a2ui.js` `ChoiceChip` binding and synced active primary button states in `examples/a2ui.html` and `examples/ag-ui.html`.

## [0.7.0] — 2026-11-21 ("Hardened React Wrappers, Multi-Framework Starters & 87/109 Production Verified")

### Added
- **Multi-Framework Starter Templates & 3-Way Comparison (`starters/`)**: Added copy-paste, StackBlitz-ready starter projects for Vanilla HTML CDN (`starters/vanilla-html`), Next.js App Router + DSD SSR (`starters/next-app-router`), React 19 + TypeScript (`starters/react-19`), Vue 3 (`starters/vue-3`), Svelte 5 (`starters/svelte-5`), and AI Chat UI (`starters/ai-chat`), plus a 3-way measured Team Directory comparison across React, Vue 3, and Vanilla (`starters/framework-comparison`).
- **Ergonomic `renderComponentToDSD` Options Overload (`src/ssr.js`)**: Added 2-argument `renderComponentToDSD(tagName, { children, ...attributes })` support alongside the existing 4-argument class signature, with unit coverage in `test/ssr-dsd.test.js`.
- **Expanded Real-Browser E2E & WCAG 2.2 AA Suite (`e2e/core-and-ai-suite.spec.js`)**: Added Playwright + `@axe-core/playwright` audits across core form controls, navigation/overlays, data display, the full AI specialist suite, and live browser execution of `examples/ledgerflow.html`, raising `QUALITY.md` Production Verified coverage from **42 / 109** to **87 / 109 (79.8%)**.

### Changed
- **Hardened `@wcomp/elementum/react` Runtime & Strict TypeScript (`src/react/runtime.js`, `tools/generate-react-wrappers.js`, `src/react/index.d.ts`)**:
  - Switched complex object/array property sync to isomorphic `useLayoutEffect` (pre-paint in browser, SSR-safe in Node.js with zero warnings).
  - Tracked applied object-prop keys and initial element defaults so removing a React prop cleanly resets stale signals and properties.
  - Removed loose `[prop: string]: any;` from `ElementumReactBaseProps`, added `data-*`, `aria-*`, FACE (`name`, `form`), and standard DOM event types, and derived unwrapped `Signal<T>` component props automatically (`ElementSignalProps<E>`).
  - Verified against real React 18 & React 19 consumers in `tools/verify-react.js` including prop removal and `@ts-expect-error` excess-property rejection.

### Fixed
- **`<el-toaster>` Empty-Viewport Click Interception (`src/components/el-toast.js`)**: Set `pointer-events: none` on `.toaster-viewport` and `.toast-list` (preserving `pointer-events: auto` on `.toast-card`) so empty toasters never intercept clicks on bottom-right page elements.
- **WCAG 2.2 AA Accessibility Fixes (`src/components/el-breadcrumb.js`, `src/components/el-rating.js`, `src/components/el-number-field.js`)**:
  - Added `role="list"` / `role="listitem"` semantics to `<el-breadcrumb>` and `<el-breadcrumb-item>` (WCAG 1.3.1).
  - Removed nested interactive buttons inside `<el-rating role="slider">` to resolve WCAG 2.5.8 target-size obscuration.
  - Forwarded accessible `aria-label` to the inner `role="spinbutton"` input in `<el-number-field>`.

## [0.6.0] — 2026-11-21 ("React Wrappers, Core Hardening & Production Readiness")

### Added
- **Official React 18/19 Wrappers (`@wcomp/elementum/react` & `@wcomp/elementum/react/runtime`)**: Added zero-dependency `createElementumReactComponent` runtime and `tools/generate-react-wrappers.js`, exporting typed React components and strict TypeScript definitions (`src/react/index.d.ts`) for all 109 custom elements with optional `peerDependencies: { react: ">=18.0.0" }`.
- **DSD Stress, Framework Interop & Showcase E2E (`e2e/framework-and-dsd-stress.spec.js`)**: Verified 54-component Declarative Shadow DOM hydration with `CLS === 0` and zero duplicate controls, React 18/19 wrapper & Vue-style event interop, keyboard-only `Tab`/`Space` Form-Associated Custom Element (FACE) `<form>` submission, and WCAG 2.2 AA `axe-core` audit on `showcase.html`.
- **Production Documentation & Showcase (`showcase.html`, `docs/migration-guide.md`, `docs/stability-and-1.0.md`, `SECURITY.md`, `CONTRIBUTING.md`)**: Added multi-component showcase app, migration guides from Shoelace/Radix UI/React Aria/Lit, formal `1.0.0` stability contract and SemVer gates, security disclosure & MCP/Agent threat model policy, and contributor promotion criteria.
- **`<el-code-block>` Syntax Highlighting & Slot Ergonomics**: Added zero-dependency, linear-time ReDoS-safe and XSS-safe tokenizer supporting `js`/`ts`, `html`, `css`, `json`, and `bash`, plus slot auto-dedent and `<template>` child support.
- **MCP Registry & Telemetry Polish (`mcp/server.js`, `server.json`, `icon.png`)**: Added JSON-RPC `ping` handler, MCP `readOnlyHint: true` annotations on all 10 tools, and a `192x192` `icon.png` in `server.json`.
- **Full 109-Component Penpot Sync & Codegen (`tools/sync-penpot-mcp.js`, `tools/penpot-to-elementum.js`)**: Expanded Penpot design-system synchronization and Elementum code generation across all 109 components and tokens.

### Fixed
- **`Computed` Error Recovery (`src/signal.js`)**: Subscribes `activeEffect` before evaluation, resets `_dirty` in `finally`, and re-throws cached `_error` cleanly on `.value` / `.peek()` reads.
- **`NodePart` Child Effect & Listener Cleanup (`src/template.js`)**: Scoped reactive child bindings via per-commit `AbortController` to prevent memory leaks across dynamic list/branch updates.
- **`<el-otp-input>` DOM Identity (`src/components/el-otp-input.js`)**: Bound cell `.value` reactively per index so input elements preserve DOM identity and focus across keystrokes.
- **`Elementum` Lifecycle Controller (`src/elementum.js`)**: Aborts stale `#abortController` instances on reconnect and resets on disconnect.
- **MCP Scaffold Comment Sanitization (`mcp/server.js`)**: Sanitized `description` inputs in `scaffold_component` (`*/` → `* /`, collapsed newlines) to prevent JSDoc comment injection.
- **SSR Attribute Stripping & FOUC Prevention (`src/ssr.js`, `src/tokens.css`)**: Added tag-scoped SSR attribute stripping, pure-Node Map attribute shim, and `:root:not([data-dsd]) :defined` FOUC guard.

## [0.5.0] — 2026-11-19 ("Async Signals, Agent Runtime & Full-Catalog Proof")

### Added
- **Async-First Signals & Error Details (`src/signal.js`)**: Added `batch()`, `asyncSignal()` (automatic reactive dependency tracking, `AbortSignal` stale-request cancellation, stale-while-revalidate `.value`, `.pending`, `.status`, structured `.error` details, `.refetch()`, `.abort()`, `.mutate()`, `.read()`), `NotReadyError`, `isPending()`, `Computed.error`, and `effect(fn, { onError })`.
- **Expanded Headless Behaviors (`@wcomp/elementum/behaviors`, 16 primitives)**: Added `prefersReducedMotion()`, `createPresenceBehavior()`, `createFocusRecovery()`, `createShortcuts()`, `createDisclosureBehavior()`, `createPopupPositioner()`, and `createHistory()`.
- **Shadow-DOM Agent Runtime Bridge (`@wcomp/elementum/agent`)**: Added `snapshot(root)`, `act(root, command, { guard })`, and `registerWebMCP(root)` (`navigator.modelContext`) so AI agents can inspect and operate Shadow DOM interfaces cleanly.
- **Automated WAI-ARIA, RTL & DSD SSR Contract Checkers (`@wcomp/elementum/testing`)**: Added `checkAriaPattern()` (9 WAI-ARIA APG patterns across nested Shadow DOM), `checkDirection()`, and `checkServerRender()`.
- **Per-Entrypoint Gzipped Size Budget Gate (`size-budget.json`, `npm run check:size`)**: Tracks all 86 entrypoints in CI (`core + behaviors + agent + ssr`: 31.8 KB, average component: 2.20 KB gzip).
- **Real-Browser 109-Component Catalog Sweep (`e2e/catalog-sweep.spec.js`, `npm run test:catalog`) & CSS Enum Gate (`tools/audit-catalog-diff.js`)**: Verifies all 109 components, every `select`/`boolean` permutation, and every example in live Chromium.
- **Distributable Agent Skills (`skills.sh.json`, `skills/elementum`, `skills/elementum-unslop`)** and **[docs/behaviors-and-agent.md](./docs/behaviors-and-agent.md)**.

### Fixed
- **Animations & Presence**: Preserved DOM identity in `<el-number-flow>` so odometer reels transition smoothly and honor `animated="false"` / `prefers-reduced-motion`; upgraded `<el-accordion>` panels to smooth CSS Grid `0fr -> 1fr` transitions; verified live `Element.getAnimations()` across 9 animated components in Playwright.
- **Component Reactivity & Catalog Bugs**: Fixed circular `<el-skeleton>` collapsing to `0px` with percentage width, `<el-toggle-group>` `single`/`multiple`/`value`/`disabled` sync and double-click unselect, `<el-otp-input>` reactive `type="password"`/`length`, `<el-number-field>` reactive stepper states, `<el-segmented-control>` `?disabled` boolean attribute, `<el-select>` & `<el-datepicker>` dynamic `attributeChanged()`, `<el-context-menu>` named `trigger` slot, `<el-pagination>` default `total="100"`, `<el-alert>` redundant `label` prop, `<el-menubar>` example tags, and `docs.html` sidebar scrollspy & click highlighting.
- **Security (CodeQL → 0 Open Alerts)**: Remediated ReDoS regexes in `src/ssr.js` & `src/template.js`, added `permissions: { contents: read }` to `.github/workflows/ci.yml`, escaped single quotes in catalog `escapeHtml()`, added inline prototype-pollution guards in `src/ag-ui.js`, and added `vbscript:` coverage in `test/security.test.js`.

## [0.4.0] — 2026-11-19 ("Real-Browser Proof")

### Added
- **Honest, Evidence-Based Quality Matrix (`QUALITY.md` via `tools/generate-quality-report.js`)**: Replaced naive string matching with structured checks for unit instantiation, dedicated `test()` blocks, direct Playwright browser E2E, `@axe-core/playwright` audits, and explicit maturity tiers (`🟢 Production Verified`, `🔵 Stable`, `🟡 Experimental`).
- **Expanded Real-Browser Playwright + `axe-core` Component E2E (`e2e/components-e2e.spec.js`)**: Direct real-browser interaction, keyboard, and WCAG 2.2 AA verification for `el-autocomplete`, `el-command`, `el-datepicker`, `el-calendar`, `el-tabs`, `el-accordion`, `el-dropdown`, `el-popover`, `el-drawer`, `el-table`, `el-tree-view`, `el-form`, `el-switch`, `el-checkbox`, and `el-dropzone`.
- **Zero-Shortcut SaaS Admin Dogfooding App (`examples/saas-admin.html` + `e2e/saas-admin.spec.js`)**: Complete admin console built exclusively with public `@wcomp/elementum` APIs (validated auth screen, searchable/filterable sortable table, invite modal dialog, activity drawer, `⌘K` command palette, dark mode, toasts, 375px mobile check, and WCAG 2.2 AA `axe-core` verified).
- **Dynamic-Topology Signal Rewiring Fuzzer (`test/signal-torture.test.js`)**: 500-step randomized dynamic branch switching proving exact equivalence and zero stale subscriber leaks.
- **Shared Search Highlighting Behavior (`@wcomp/elementum/behaviors`)**: Added `splitMatchSegments()` and `highlightMatch()` wired into both `<el-autocomplete>` and `<el-command>`.
- **Downloadable CI Quality Artifacts (`.github/workflows/ci.yml`)**: Uploads `playwright-e2e-report` and `quality-matrix` on every CI run.

## [0.3.0] — 2026-11-18 ("Verified & Consumable")

### Added
- **External Consumer Tarball Verification (`npm run verify:consumer`)**: Packs the real npm `.tgz`, installs it into an isolated external temp project, and verifies all 7 ESM subpath exports, pure-Node DSD SSR, AG-UI, Behaviors, and strict TypeScript consumer compilation (`tsc --noEmit --strict`).
- **Strict TypeScript Release Gate (`npm run typecheck`)**: Fixed `ElNumberFlow.prefix` and `ElOtpInput.autofocus` `lib.dom.d.ts` clashes so `src/index.d.ts` compiles cleanly under `--strict`.
- **1,000-Graph Multi-Seed Signal Fuzzer (`test/signal-torture.test.js`)**: Expanded from 100 to 1,000 randomized DAGs across 5 deterministic seeds with deep chains, mid-run subscription disposal, and effect exception-recovery testing.
- **Deep Behavior-Layer Edge-Case Suite (`test/behaviors.test.js`)**: Hidden/disabled/dynamic item skipping and Unicode typeahead in `createRovingFocus`, 3-level nesting & `AbortSignal` disconnect cleanup in `createDismissableLayer`, and keyboard-vs-pointer final-order parity in `createReorderBehavior`.
- **Auto-Generated Component Quality Matrix (`QUALITY.md` via `npm run quality:report`)** and **One-Command Full Verification (`npm run verify:all`)**.
- **Stricter CI Matrix (`.github/workflows/ci.yml`)**: Added `macos-latest` (9-way Node/OS matrix), enforced strict `npm ci`, enforced `--test-coverage-lines=95`, and added the `typecheck-and-consumer` job.

## [0.2.0] — 2026-11-18 ("Trust & Proof")

### Added
- **React-Aria-Inspired Behavior Layer (`@wcomp/elementum/behaviors`)**:
  - `createPressBehavior` (mouse/touch/keyboard normalization, no sticky mobile `:hover`)
  - `createRovingFocus` (Arrow/Home/End, 500ms typeahead, automatic `dir="rtl"` reversal)
  - `createDismissableLayer` (top-most-first nested overlay Escape & outside-click stack)
  - `createSelectionBehavior` (single, multiple, `Shift`-range, `selectAll`, `disabledKeys`)
  - `createReorderBehavior` (keyboard grab/move/drop/cancel + pointer HTML5 DnD + live announcements)
  - `announce()` / `clearAnnouncer()` WCAG screen-reader LiveAnnouncer
  - `setHostState()` reflecting both `data-*` attributes and native `ElementInternals.states`
  - Zero-dependency native `Intl` locale support (`locale` attribute on `<el-calendar>` & `<el-number-flow>`)
- **Headless `unstyled` Mode**: Opt-in `unstyled` attribute on any Elementum component to skip Shadow DOM stylesheets while keeping behavior, `::part()`, and `[data-*]` states.
- **Core Signal Engine Hardening & Fuzzing (`test/signal-torture.test.js`)**:
  - Circular dependency detection in `Computed` (throws safely instead of stack overflow).
  - Re-entrancy guard in `ReactiveEffect` (prevents infinite self-mutation loops).
  - Fresh `Computed.peek()` evaluation + 100-graph randomized DAG fuzzer.
- **Real-Browser Playwright + `@axe-core/playwright` E2E Suite (`e2e/`)**:
  - Automated Chromium, Firefox & WebKit CI verification for `<el-dialog>` focus restoration, `ElementInternals` forms, live `/ssr?hydrate=0` & `/ssr?hydrate=1` DSD hydration, and WCAG 2.2 AA `axe-core` audits.
- **Security & MCP Hardening (`test/security.test.js`, `mcp/server.js`)**:
  - Added `lint_accessibility` (with explicit static-lint disclosure), `suggest_component`, `validate_component_usage`, and `get_component_maturity`.
  - Added 128 KB payload cap, tag/attribute injection guards, and XSS/prototype-pollution security tests.
- **Interactive AG-UI Live Demo (`examples/ag-ui.html`)** and reproducible benchmark runner (`npm run bench`).

## [0.1.0] — 2026-11-18

### Added
- Initial release of `@wcomp/elementum` with 109 zero-dependency Web Components, micro-signals, W3C DTCG tokens, Declarative Shadow DOM SSR, AG-UI adapter, Penpot/Figma token sync, and MCP server.
