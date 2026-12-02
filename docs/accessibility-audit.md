# Accessibility & Manual Assistive-Technology Audit Log

Automated checks catch roughly 30–50% of WCAG issues (missing labels, invalid ARIA attribute combinations, target sizes, and color contrast). `@wcomp/elementum` separates **automated continuous proof** from **human screen-reader and keyboard sign-off** required before tagging `1.0.0`.

---

## 1. Automated Continuous Verification (`115 / 115` Components)

| Verification Layer | Command | Scope & Coverage |
| :--- | :--- | :--- |
| **`@axe-core/playwright` WCAG 2.2 AA** | `npm run test:e2e` | **115 / 115** components verified in live Chromium, Firefox & WebKit (`QUALITY.md`: 115 Production Verified) |
| **WAI-ARIA APG Pattern Validators** | `npm test` (`checkAriaPattern()`) | Automated role, focusability, `aria-*` state, and Shadow DOM structural checks |
| **Keyboard-Only APG State Machines (10 Complex Widgets)** | `e2e/a11y-keyboard-apg.spec.js`, `e2e/browser-verification.spec.js`, `e2e/framework-and-dsd-stress.spec.js` | Real `Arrow` / `Home` / `End` / `Tab` / `Space` / `Enter` / `Escape` keyboard state machines across all 10 composite widgets + modal `<dialog>` focus restoration |
| **Mobile Reflow & Touch Target Check** | Playwright `375px` + WCAG 2.5.8 | Verifies `scrollWidth <= innerWidth` and `>= 24x24px` target sizes on interactive controls |

---

## 2. Manual Assistive-Technology Sign-Off Matrix (Pre-`1.0.0` Release Gate)

Human sign-off is tracked separately from CI automation. Before removing pre-release status and tagging `1.0.0`, test each high-complexity composite widget with **NVDA + Chrome/Firefox (Windows)**, **VoiceOver + Safari (macOS)**, **keyboard-only**, **200%/400% zoom**, and **Windows High Contrast (`forced-colors: active`)**:

| Component | Automated Contract | Keyboard / Interaction Sequence to Verify | Expected Screen Reader & Focus Behavior | Manual AT Sign-Off |
| :--- | :---: | :--- | :--- | :---: |
| `<el-dialog>` | ✅ Verified | `Enter`/`Space` open -> open nested `<el-dropdown>` or `<el-popover>` -> `Escape` #1 -> `Escape` #2 | `Escape` #1 closes only nested overlay and restores focus to its trigger; `Escape` #2 closes dialog and restores focus to dialog opener; scroll lock persists across stacked `<el-drawer>` | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-alert-dialog>` | ✅ Verified | `Tab` between Cancel/Confirm -> `Escape` / Confirm action | Announced as `alertdialog`; urgent description read automatically; focus restores cleanly | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-autocomplete>` | ✅ Verified | Type query (incl. CJK IME composition) -> `ArrowDown`/`ArrowUp` -> `Enter` -> trigger offline/503 error -> activate **Retry** | IME `Enter` never selects prematurely; `combobox` announces expanded state, `aria-activedescendant`, and error `role="alert"` with keyboard-reachable **Retry** button | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-command>` | ✅ Verified | `Ctrl+K`/`Cmd+K` -> push sub-page -> type filter -> clear query -> `Backspace` / `Escape` | Search input focused immediately; sub-page `.page-crumb` back button reachable; `Backspace` on empty query or `Escape` pops sub-page before closing palette | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-datepicker>` & `<el-calendar>` | ✅ Verified | Type ISO/US date or out-of-range date (`min`/`max`) -> `ArrowDown` opens calendar onto active day -> arrow across disabled days -> `Enter` | Out-of-range dates announce invalid state (`aria-invalid="true"`); disabled days announce `disabled` and are skipped by arrow keys; `ArrowDown` lands focus directly on active day | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-select>` & `<el-dropdown>` | ✅ Verified | `<el-select>`: type `"can"` -> verify jump to `"Canada"`. `<el-dropdown>`: `ArrowDown` on trigger -> `ArrowUp`/`Down`/`Home`/`End` + typeahead -> `Escape` | `<el-select>` updates `aria-activedescendant` and announces matched label; `<el-dropdown>` roves focus across items without double-jumping and restores trigger focus on `Escape` | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-popover>` | ✅ Verified | Trigger opens -> `Escape` closes (both standalone and nested inside `<el-dialog>`) | Closes cleanly on `Escape` without closing parent `<el-dialog>`, restoring focus to `[slot="trigger"]` | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-tabs>` | ✅ Verified | `Tab` enters active tab -> `ArrowLeft`/`ArrowRight`/`Home`/`End` -> `Tab` into panel | `tablist` / `tab` (`aria-selected="true"`) / `tabpanel` (`aria-labelledby`) relationship announced | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-table>` | ✅ Verified | Toggle `virtual` (10k rows) -> `Tab` to scrollable region -> click sortable header -> apply `filter` -> toggle `loading` | Scrollable container is keyboard-focusable (`tabindex="0"`); headers announce `aria-sort` + polite live announcement; `aria-rowcount`/`aria-rowindex` match dataset; `loading` announces `aria-busy="true"` | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-tree-view>` | ✅ Verified | `ArrowDown`/`Up` -> first-letter typeahead -> `ArrowRight` on `lazy` node -> wait for children | Typeahead jumps to matching node; `lazy` expand announces `aria-busy="true"` until children load; `aria-expanded` and selection states read cleanly | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-navigation-menu>` | ✅ Verified | `Enter`/`Space` trigger button -> `Tab` into panel links -> `Escape` closes | Trigger button updates `aria-expanded`; Escape closes viewport without trapping focus | ⏳ Pending (`1.0.0-rc.1`) |
| `<el-drawer>` | ✅ Verified | Open drawer (and nested over `<el-dialog>`) -> `Tab` through panel -> `Escape` closes | Slide-over traps focus, shares ref-counted body scroll lock with `<el-dialog>`, and restores focus on close | ⏳ Pending (`1.0.0-rc.1`) |

---

## 3. CJK IME, Zoom & Mobile Safari Manual Checks

Run these cross-cutting checks during the same pre-`1.0.0` session:

- [ ] **CJK IME Composition (macOS Pinyin / Japanese / Korean)**: Confirm pressing `Enter` to commit a candidate in `<el-autocomplete>`, `<el-command>`, `<el-datepicker>`, and `<el-prompt-input>` does **not** trigger selection or form submission.
- [ ] **iOS Safari Touch & OTP**: Confirm `<el-otp-input>` triggers native SMS autofill (`one-time-code`), `<el-input>`/`<el-select>` do not trigger iOS auto-zoom (`font-size >= 16px`), and `<el-drawer>` swipe-to-dismiss does not scroll the background page.
- [ ] **200% / 400% Zoom & `forced-colors: active`**: Confirm zero horizontal overflow at 320px CSS viewport and visible focus rings on all controls in Windows High Contrast mode.

---

## 4. Recording Manual Test Sessions

Contributors completing a manual assistive-technology verification pass (see [`CONTRIBUTING.md`](../CONTRIBUTING.md#4-manual-accessibility-verification-protocol)) should append a dated entry below with exact **OS, Browser, AT version, Components tested, Findings, and Remediation PR**:

| Date | Reviewer | Environment (OS / Browser / AT) | Components Verified | Outcome / Notes |
| :--- | :--- | :--- | :--- | :--- |
| _TBD_ | _Open for `1.0.0-rc.1` audit_ | Windows + NVDA / macOS + VoiceOver / iOS Safari | All 12 widgets + IME & Mobile checks above | Updated with Steps 1–6 hardened interaction checks |

