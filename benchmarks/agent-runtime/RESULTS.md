# Elementum Agent-Operation Runtime Benchmark Results

> Measured via `npm run bench:runtime -- --write` (median of 5 runs, Node v22.23.5, zero external API keys required).

## Task
Operate a live 9-control Elementum Project Settings & Workflow screen:
1. Rename Project Name (`Apollo` → `Atlas`), Slug (`apollo-prod` → `atlas-prod`), and Region (`us-east-1` → `eu-west-1`).
2. Toggle **Audit Logging**, **Slack Alerts**, and **Require MFA**.
3. Click **Save Settings**.
4. In Arm C, also verify that `data-agent-confirm` blocks an unapproved **Delete Workflow** click and that `session.undo()` reverts all mutations in one call.

## Measured Results

| Runtime Strategy | Tool Calls | Serialized Payload | Est. Tokens (`bytes / 4`) | Median Time | Verified |
| :--- | ---: | ---: | ---: | ---: | :---: |
| **Browser-Tool Baseline (per-step DOM read + click)** | 14 | 11,796 B | 2,949 | 7.38 ms | PASS |
| **Elementum WebMCP (snapshot + single-step act)** | 8 | 1,756 B | 439 | 2.72 ms | PASS |
| **Elementum Batch WebMCP (snapshot + batch act + undo)** | **2** | **1,685 B** | **422** | **2.26 ms** | **PASS** |

**Summary Delta (Batch WebMCP vs. Per-Step Browser Clicking):**
- **86% fewer tool calls** (14 → 2)
- **86% fewer serialized tokens** (2,949 → 422)
- **100% deterministic rollback** via `session.undo()` and **declarative safety gating** via `data-agent-confirm`.
