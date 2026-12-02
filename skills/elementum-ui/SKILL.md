---
name: elementum-ui
description: Compose accessible, zero-dependency user interfaces using @wcomp/elementum's 115 Web Components, micro-signals, and Form-Associated Custom Elements (FACE). Use when building or refactoring UI with Elementum.
---

# Elementum UI Engineering Skill

Use `@wcomp/elementum` primitives directly—do **not** reach for React, Tailwind utility walls, or hand-rolled `<div>` modals/inputs when an Elementum Custom Element exists.

## Core Rules
1. **Zero Runtime Dependencies**: Import `@wcomp/elementum` and `@wcomp/elementum/tokens.css` via native ES modules (`<script type="module">`).
2. **Verify Schema Before Writing Markup**: Read [CATALOG.md](./CATALOG.md) or query the Elementum MCP server (`list_components`, `get_component_doc`) so you never invent nonexistent attributes or slots.
3. **Reactive Signal Bindings**:
   - Inside `html` tagged templates, pass either the signal object (`${this.count}`) or a closure (`${() => this.count.value}`).
   - **Never** evaluate `${this.count.value}` directly outside an arrow function—it unwraps once at mount and stops updating.
   - Use `.prop=${...}` for JS properties, `?attr=${...}` for boolean attributes, and `@event=${...}` for listeners.
4. **Native Form Participation (FACE)**: Place `<el-input>`, `<el-select>`, `<el-textarea>`, `<el-checkbox>`, `<el-radio-group>`, `<el-switch>`, `<el-slider>`, `<el-datepicker>`, `<el-otp-input>`, `<el-autocomplete>`, and `<el-segmented-control>` inside native `<form>` elements—they integrate with `FormData`, `reportValidity()`, and `form.reset()`.
5. **Theming & Contrast**:
   - Use `--el-*` CSS custom properties (`--el-surface-base`, `--el-surface-card`, `--el-text-primary`, `--el-border-translucent`, `--el-shadow-card`) rather than hardcoded hex colors.
   - Always test both Light (`:root`) and Dark (`:root[data-theme="dark"]`) modes, especially hover states on secondary/ghost controls.
6. **Agentic / AG-UI Frontends**: Use `createAgUiStore()` + `<el-prompt-input>`, `<el-reasoning-card>`, `<el-streaming-text>`, `<el-tool-call>` (HITL approval), and `<el-number-flow>` to bind live SSE agent streams directly to DOM nodes without virtual-DOM re-render cascades.
7. **Design the Unhappy Path & Progressive Disclosure**: Always wire all 4 UI states—**loading** (`<el-skeleton>`), **empty** (`<el-empty-state>`), **error + retry** (`<el-alert variant="danger">` + `asyncSignal.refetch()`), and **partial data** (`<el-avatar>` initials / fallback copy). Keep one `variant="primary"` CTA with a concise 1–4 word label per view and collapse >7 secondary options into `<el-collapsible>` or `<el-dropdown>`.
8. **Avoid Structural AI-UI Tells**:
   - **Earn every element:** Never cargo-cult menu items or headers from generic SaaS templates (e.g., showing an email header in a single-account app or duplicating an already-visible Help link).
   - **Interactive setup over tour modals:** Never build multi-slide "Welcome" tour modals; build a 1–2 step intent-tailored setup (`<el-radio-card-group>` / `<el-checkbox-card>`) that configures the workspace and stays editable later.
   - **Break the sidebar-only trap:** Cross-link domain nouns (project, owner, customer, invoice) between views and wrap key references in `<el-preview-card>` or `<el-popover trigger="hover long-press">` showing only the 2–3 contextual facts needed without leaving the page.
