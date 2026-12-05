---
description: Use when searching or filtering Sales/IT jobs for Maicon (geo, salary, full-time rules).
---

# Job search

1. Confirm profile filters with the stored profile (defaults: Davenport/FL + ~30mi Orlando area + remote, full-time, base salary required, min US$ 50k, tracks Sales + IT).
2. Call `search_jobs` (optional `track` or `query`).
3. Call `list_pending_jobs` and send each new pending job to Telegram via `send_telegram` with `jobId`.
4. Never mark a job approved yourself unless the user explicitly approved it (Telegram button or clear text).
5. Reply to the user in Portuguese summarizing count, tracks, and next approve/reject action.
