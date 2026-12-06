/**
 * <el-table>
 * Fine-grained reactive data table with column sorting and row selection.
 */

import { Elementum } from '../elementum.js';
import { html, css } from '../template.js';
import { signal, computed } from '../signal.js';

export class ElTable extends Elementum {
  static observedAttributes = [
    'selectable',
    'data',
    'columns',
    'hover',
    'striped',
    'filter',
    'highlight-only',
    'virtual',
    'row-height',
    'loading',
  ];

  selectable = signal(false);
  hover = signal(false);
  striped = signal(false);
  filter = signal('');
  highlightOnly = signal(false);
  virtual = signal(false);
  rowHeight = signal(44);
  loading = signal(false);
  selected = signal([]); // Array of selected row indices/keys
  sortKey = signal('');
  sortDirection = signal(''); // 'asc' | 'desc' | ''

  #dataSignal = signal([]);
  #columnsSignal = signal([]);
  #announcement = signal('');
  #scrollTop = signal(0);

  constructor() {
    super();
    Object.defineProperty(this, 'data', {
      get: () => this.#dataSignal,
      set: (val) => {
        this.#applyData(val);
      },
      configurable: true
    });

    Object.defineProperty(this, 'columns', {
      get: () => this.#columnsSignal,
      set: (val) => {
        this.#applyColumns(val);
      },
      configurable: true
    });
  }

  get tableData() {
    return this.#dataSignal.value;
  }

  set tableData(val) {
    this.#applyData(val);
  }

  get tableColumns() {
    return this.#columnsSignal.value;
  }

  set tableColumns(val) {
    this.#applyColumns(val);
  }

  #applyData(val) {
    let list = [];
    if (Array.isArray(val)) {
      list = val;
    } else if (typeof val === 'string') {
      try {
        list = JSON.parse(val);
      } catch {
        list = [];
      }
    }
    this.#dataSignal.value = list;

    // Auto-infer columns if not already defined
    if ((!this.#columnsSignal.value || this.#columnsSignal.value.length === 0) && list.length > 0) {
      const first = list[0];
      if (first && typeof first === 'object') {
        this.#columnsSignal.value = Object.keys(first).map((key) => ({
          key,
          label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '),
          sortable: true
        }));
      }
    }
  }

  #applyColumns(val) {
    let cols = [];
    if (Array.isArray(val)) {
      cols = val;
    } else if (typeof val === 'string') {
      try {
        cols = JSON.parse(val);
      } catch {
        cols = [];
      }
    }
    this.#columnsSignal.value = cols;
  }

  sortedData = computed(() => {
    const raw = this.#dataSignal.value;
    let list = Array.isArray(raw) ? [...raw] : [];
    const q = String(this.filter.value || '').trim().toLowerCase();
    if (q && !this.highlightOnly.value) {
      const cols = Array.isArray(this.#columnsSignal.value) ? this.#columnsSignal.value : [];
      list = list.filter((row) => {
        if (!row || typeof row !== 'object') return false;
        const vals = cols.length > 0 ? cols.map((c) => row[c.key]) : Object.values(row);
        return vals.some((v) => v != null && String(v).toLowerCase().includes(q));
      });
    }
    const key = this.sortKey.value;
    const dir = this.sortDirection.value;

    if (!key || !dir) return list;

    return list.sort((a, b) => {
      const valA = a[key];
      const valB = b[key];

      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      let comparison = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        comparison = valA - valB;
      } else {
        comparison = String(valA).localeCompare(String(valB));
      }

      return dir === 'desc' ? -comparison : comparison;
    });
  });

  static styles = css`
    :host {
      display: block;
      width: 100%;
      max-width: 100%;
      font-family: inherit;
    }

    .table-scroll {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior-x: contain;
    }

    .table-scroll:focus-visible {
      outline: 2px solid var(--el-focus-ring, #2563eb);
      outline-offset: -2px;
    }

    table {
      width: 100%;
      min-width: 480px;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
      color: var(--el-text-base, #111827);
    }

    th {
      background: var(--el-surface-muted, #f8fafc);
      padding: 12px 16px;
      font-weight: 600;
      color: var(--el-text-secondary, #475569);
      border-bottom: 2px solid var(--el-surface-border, #e2e8f0);
      user-select: none;
    }

    th.sortable {
      padding: 0;
    }

    .sort-btn {
      display: inline-flex;
      align-items: center;
      width: 100%;
      padding: 12px 16px;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      text-align: inherit;
      cursor: pointer;
      transition: background-color 0.15s ease;
    }

    .sort-btn:hover {
      background: var(--el-surface-border, #e2e8f0);
    }

    .sort-btn:focus-visible {
      outline: 2px solid var(--el-focus-ring, #2563eb);
      outline-offset: -2px;
    }

    .sort-icon {
      display: inline-block;
      margin-left: 6px;
      font-size: 0.75rem;
      color: var(--el-text-muted, #94a3b8);
    }

    .sort-icon.active {
      color: var(--el-color-primary-text, #1d4ed8);
    }

    td {
      padding: 12px 16px;
      border-bottom: 1px solid var(--el-surface-border, #f1f5f9);
      transition: background-color 0.1s ease;
    }

    :host([striped]) tbody tr:nth-child(even) td {
      background: var(--el-surface-muted, #f8fafc);
    }

    :host([hover]) tbody tr:hover td {
      background: rgba(37, 99, 235, 0.08);
      cursor: pointer;
    }

    :host([hover][striped]) tbody tr:nth-child(even):hover td {
      background: rgba(37, 99, 235, 0.12);
    }

    tr.selected td {
      background: rgba(37, 99, 235, 0.08);
    }

    .checkbox-cell {
      width: 40px;
      text-align: center;
      padding-left: 12px;
      padding-right: 8px;
    }

    input[type="checkbox"] {
      cursor: pointer;
      width: 16px;
      height: 16px;
      accent-color: var(--el-color-primary, #2563eb);
    }

    mark.match-highlight {
      background: color-mix(in srgb, var(--el-color-primary, #2563eb) 22%, transparent);
      color: var(--el-color-primary-text, #1d4ed8);
      font-weight: 600;
      padding: 0 2px;
      border-radius: 3px;
    }

    .empty-row td {
      text-align: center;
      padding: 24px 16px;
      color: var(--el-text-muted, #64748b);
    }

    :host([virtual]) .table-scroll {
      max-height: var(--el-table-height, 400px);
      overflow-y: auto;
      position: relative;
    }

    :host([virtual]) thead th {
      position: sticky;
      top: 0;
      z-index: 1;
    }

    .virtual-spacer td {
      padding: 0;
      border: 0;
      background: transparent !important;
    }

    .skeleton-bar {
      display: block;
      height: 14px;
      border-radius: 4px;
      background: linear-gradient(90deg, var(--el-surface-muted, #f1f5f9) 25%, var(--el-surface-border, #e2e8f0) 50%, var(--el-surface-muted, #f1f5f9) 75%);
      background-size: 200% 100%;
      animation: el-table-shimmer 1.4s ease-in-out infinite;
    }

    @keyframes el-table-shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      .skeleton-bar { animation: none; }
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
  `;

  connected() {
    this.selectable.value = this.hasAttribute('selectable');
    this.hover.value = this.hasAttribute('hover');
    this.striped.value = this.hasAttribute('striped');
    this.filter.value = this.getAttribute('filter') || '';
    this.highlightOnly.value = this.hasAttribute('highlight-only') && this.getAttribute('highlight-only') !== 'false';
    this.virtual.value = this.hasAttribute('virtual') && this.getAttribute('virtual') !== 'false';
    this.loading.value = this.hasAttribute('loading') && this.getAttribute('loading') !== 'false';
    const rh = Number(this.getAttribute('row-height'));
    if (rh > 0) this.rowHeight.value = rh;
    if (this.hasAttribute('columns')) {
      this.#applyColumns(this.getAttribute('columns'));
    }
    if (this.hasAttribute('data')) {
      this.#applyData(this.getAttribute('data'));
    } else if (this.#dataSignal.value.length === 0) {
      const slottedTable = this.querySelector('table');
      if (slottedTable) {
        const headers = Array.from(slottedTable.querySelectorAll('thead th, tr:first-child th')).map((th, i) => {
          const text = th.textContent.trim();
          return {
            key: th.getAttribute('data-key') || text.toLowerCase().replace(/[^a-z0-9_]/g, '_') || `col_${i}`,
            label: text || `Column ${i + 1}`,
            sortable: true
          };
        });
        const rows = Array.from(slottedTable.querySelectorAll('tbody tr')).map(tr => {
          const cells = Array.from(tr.querySelectorAll('td'));
          const rowObj = {};
          cells.forEach((td, i) => {
            const key = headers[i]?.key || `col_${i}`;
            rowObj[key] = td.textContent.trim();
          });
          return rowObj;
        });
        if (headers.length > 0) this.#columnsSignal.value = headers;
        if (rows.length > 0) this.#dataSignal.value = rows;
        slottedTable.style.display = 'none';
      }
    }
  }

  attributeChanged(name, oldValue, newValue) {
    if (name === 'selectable') {
      this.selectable.value = newValue !== null && newValue !== 'false';
      return true;
    } else if (name === 'hover') {
      this.hover.value = newValue !== null && newValue !== 'false';
      return true;
    } else if (name === 'striped') {
      this.striped.value = newValue !== null && newValue !== 'false';
      return true;
    } else if (name === 'filter') {
      this.filter.value = newValue ?? '';
      if (newValue) {
        const count = this.sortedData.value.length;
        this.#announcement.value = `${count} matching ${count === 1 ? 'row' : 'rows'}`;
      }
      return true;
    } else if (name === 'highlight-only') {
      this.highlightOnly.value = newValue !== null && newValue !== 'false';
      return true;
    } else if (name === 'virtual') {
      this.virtual.value = newValue !== null && newValue !== 'false';
      return true;
    } else if (name === 'row-height') {
      const rh = Number(newValue);
      if (rh > 0) this.rowHeight.value = rh;
      return true;
    } else if (name === 'loading') {
      this.loading.value = newValue !== null && newValue !== 'false';
      return true;
    } else if (name === 'data') {
      this.#applyData(newValue);
      return true;
    } else if (name === 'columns') {
      this.#applyColumns(newValue);
      return true;
    }
  }

  #onScroll = (e) => {
    if (!this.virtual.value) return;
    const next = e.target?.scrollTop ?? 0;
    if (
      next !== this.#scrollTop.value &&
      (next === 0 || Math.abs(next - this.#scrollTop.value) >= Math.max(8, this.rowHeight.value / 2))
    ) {
      this.#scrollTop.value = next;
    }
  };

  #appendCellText(td, text, queryLower) {
    if (!queryLower) {
      td.textContent = text;
      return;
    }
    const lower = text.toLowerCase();
    let pos = 0;
    let idx = lower.indexOf(queryLower, pos);
    if (idx === -1) {
      td.textContent = text;
      return;
    }
    while (idx !== -1) {
      if (idx > pos) td.appendChild(document.createTextNode(text.slice(pos, idx)));
      const mark = document.createElement('mark');
      mark.className = 'match-highlight';
      mark.setAttribute('part', 'highlight');
      mark.textContent = text.slice(idx, idx + queryLower.length);
      td.appendChild(mark);
      pos = idx + queryLower.length;
      idx = lower.indexOf(queryLower, pos);
    }
    if (pos < text.length) td.appendChild(document.createTextNode(text.slice(pos)));
  }

  sortBy(key) {
    if (this.sortKey.value === key) {
      if (this.sortDirection.value === 'asc') {
        this.sortDirection.value = 'desc';
      } else if (this.sortDirection.value === 'desc') {
        this.sortKey.value = '';
        this.sortDirection.value = '';
      }
    } else {
      this.sortKey.value = key;
      this.sortDirection.value = 'asc';
    }

    const col = (this.#columnsSignal.value || []).find((c) => c.key === key);
    const label = col?.label || key;
    this.#announcement.value = this.sortDirection.value
      ? `Sorted by ${label} ${this.sortDirection.value === 'asc' ? 'ascending' : 'descending'}`
      : 'Sort cleared';

    this.emit('sort', {
      key: this.sortKey.value,
      direction: this.sortDirection.value,
    });
  }

  toggleSelectAll() {
    const dataList = this.sortedData.value;
    if (this.selected.value.length === dataList.length && dataList.length > 0) {
      this.selected.value = [];
    } else {
      this.selected.value = dataList.map((_, i) => i);
    }
    this.emit('selectionchange', { selected: this.selected.value });
  }

  toggleRow(index) {
    const cur = [...this.selected.value];
    const exists = cur.indexOf(index);
    if (exists > -1) {
      cur.splice(exists, 1);
    } else {
      cur.push(index);
    }
    this.selected.value = cur;
    this.emit('selectionchange', { selected: this.selected.value });
  }

  isRowSelected(index) {
    return this.selected.value.includes(index);
  }

  #createSpacer(height, colSpan) {
    const tr = document.createElement('tr');
    tr.className = 'virtual-spacer';
    tr.setAttribute('aria-hidden', 'true');
    const td = document.createElement('td');
    td.colSpan = colSpan;
    td.style.height = `${height}px`;
    tr.appendChild(td);
    return tr;
  }

  render() {
    return html`
      <div
        class="table-scroll"
        part="scroll"
        role="region"
        aria-label=${() => this.getAttribute('aria-label') || 'Data table'}
        tabindex="0"
        @scroll=${this.#onScroll}
      >
        <table
          part="table"
          aria-busy=${() => (this.loading.value ? 'true' : 'false')}
          aria-rowcount=${() => String(this.sortedData.value.length + 1)}
        >
          <thead>
            <tr aria-rowindex="1">
              ${() =>
                this.selectable.value
                  ? html`
                      <th class="checkbox-cell">
                        <input
                          type="checkbox"
                          aria-label="Select all rows"
                          .checked=${() =>
                            this.sortedData.value.length > 0 &&
                            this.selected.value.length === this.sortedData.value.length}
                          @change=${() => this.toggleSelectAll()}
                        />
                      </th>
                    `
                  : ''}
              ${() => {
                const cols = Array.isArray(this.columns.value) ? this.columns.value : [];
                return cols.map(
                  (col) => html`
                    <th
                      class=${col.sortable ? 'sortable' : ''}
                      style=${col.width ? `width: ${col.width};` : ''}
                      aria-sort=${() =>
                        col.sortable
                          ? this.sortKey.value === col.key
                            ? this.sortDirection.value === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                          : null}
                    >
                      ${col.sortable
                        ? html`
                            <button
                              type="button"
                              class="sort-btn"
                              part="sort-button"
                              @click=${() => this.sortBy(col.key)}
                            >
                              ${col.label || col.key}
                              <span
                                class=${() =>
                                  `sort-icon ${this.sortKey.value === col.key ? 'active' : ''}`}
                                aria-hidden="true"
                              >
                                ${() =>
                                  this.sortKey.value === col.key
                                    ? this.sortDirection.value === 'asc'
                                      ? '▲'
                                      : '▼'
                                    : '⇅'}
                              </span>
                            </button>
                          `
                        : col.label || col.key}
                    </th>
                  `
                );
              }}
            </tr>
          </thead>
          <tbody>
            ${() => {
              const rows = Array.isArray(this.sortedData.value) ? this.sortedData.value : [];
              const cols = Array.isArray(this.columns.value) ? this.columns.value : [];
              const isSelectable = this.selectable.value;
              const isLoading = this.loading.value;
              const isVirtual = this.virtual.value;
              const colSpan = Math.max(1, cols.length + (isSelectable ? 1 : 0));
              const selectedSet = new Set(this.selected.value);
              const queryLower = String(this.filter.value || '').trim().toLowerCase();

              if (typeof document !== 'undefined') {
                const frag = document.createDocumentFragment();
                if (isLoading) {
                  for (let r = 0; r < 5; r++) {
                    const tr = document.createElement('tr');
                    tr.className = 'skeleton-row';
                    tr.setAttribute('aria-hidden', 'true');
                    for (let c = 0; c < colSpan; c++) {
                      const td = document.createElement('td');
                      const bar = document.createElement('span');
                      bar.className = 'skeleton-bar';
                      td.appendChild(bar);
                      tr.appendChild(td);
                    }
                    frag.appendChild(tr);
                  }
                  return frag;
                }
                if (rows.length === 0 && queryLower) {
                  const tr = document.createElement('tr');
                  tr.className = 'empty-row';
                  const td = document.createElement('td');
                  td.colSpan = colSpan;
                  td.setAttribute('part', 'empty');
                  td.textContent = 'No matching rows';
                  tr.appendChild(td);
                  frag.appendChild(tr);
                  return frag;
                }

                let start = 0;
                let end = rows.length;
                let topPad = 0;
                let bottomPad = 0;
                if (isVirtual && rows.length > 0) {
                  const rowH = this.rowHeight.value || 44;
                  const scrollEl = this.root?.querySelector('.table-scroll');
                  const containerH = scrollEl?.clientHeight || 400;
                  const overscan = 5;
                  start = Math.max(0, Math.floor(this.#scrollTop.value / rowH) - overscan);
                  end = Math.min(rows.length, start + Math.ceil(containerH / rowH) + overscan * 2);
                  topPad = start * rowH;
                  bottomPad = (rows.length - end) * rowH;
                }

                if (topPad > 0) frag.appendChild(this.#createSpacer(topPad, colSpan));
                for (let idx = start; idx < end; idx++) {
                  const row = rows[idx];
                  const tr = document.createElement('tr');
                  tr.setAttribute('aria-rowindex', String(idx + 2));
                  const isSelected = selectedSet.has(idx);
                  if (isSelected) tr.className = 'selected';
                  if (isSelectable) {
                    const tdCb = document.createElement('td');
                    tdCb.className = 'checkbox-cell';
                    const cb = document.createElement('input');
                    cb.type = 'checkbox';
                    cb.setAttribute('aria-label', `Select row ${idx + 1}`);
                    cb.checked = isSelected;
                    cb.addEventListener('change', () => this.toggleRow(idx));
                    tdCb.appendChild(cb);
                    tr.appendChild(tdCb);
                  }
                  for (let c = 0; c < cols.length; c++) {
                    const td = document.createElement('td');
                    const val = row[cols[c].key];
                    this.#appendCellText(td, val == null ? '' : String(val), queryLower);
                    tr.appendChild(td);
                  }
                  frag.appendChild(tr);
                }
                if (bottomPad > 0) frag.appendChild(this.#createSpacer(bottomPad, colSpan));
                return frag;
              }
              return rows.map((row, idx) => {
                const isSelected = selectedSet.has(idx);
                return html`
                  <tr class=${isSelected ? 'selected' : ''} aria-rowindex=${String(idx + 2)}>
                    ${isSelectable
                      ? html`
                          <td class="checkbox-cell">
                            <input
                              type="checkbox"
                              aria-label=${`Select row ${idx + 1}`}
                              .checked=${isSelected}
                              @change=${() => this.toggleRow(idx)}
                            />
                          </td>
                        `
                      : ''}
                    ${cols.map((col) => html`<td>${row[col.key] ?? ''}</td>`)}
                  </tr>
                `;
              });
            }}
          </tbody>
        </table>
      </div>
      <div class="sr-only" aria-live="polite" aria-atomic="true">${() => this.#announcement.value}</div>
    `;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('el-table')) {
  customElements.define('el-table', ElTable);
}
