---
description: Use when searching or filtering Sales/IT jobs for Maicon (geo, salary, full-time rules).
---

# Job search

1. Confirm profile filters with the stored profile (defaults: Davenport/FL + ~30mi Orlando area + remote, full-time, base salary required, min US$ 50k, tracks Sales + IT).
2. Call `search_jobs` (optional `track` or `query`). Search works without Telegram secrets.
3. Call `list_pending_jobs` and **always** present the pending jobs in the current chat (id, title, company, salary, url).
4. Only if Telegram is configured (profile has `telegramChatId` and `send_telegram` does not error on missing token), also send each new pending job via `send_telegram` with `jobId`.
5. Never mark a job approved yourself unless the user explicitly approved it (Telegram button or clear text like `aprovo <jobId>`).
6. Reply in Portuguese summarizing count, tracks, source/note from `search_jobs`, and how to approve/reject next.
