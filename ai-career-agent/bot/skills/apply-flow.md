---
description: Use for the gated apply flow after explicit job approval and resume optimization.
---

# Apply flow

1. Hard gate: `apply_to_job` must refuse unless the job is approved in `host.kv`.
2. Run `optimize_resume` first; pass `optimizedResumePath` into `apply_to_job`.
3. Happy path is **auto-apply** (portal Approve → Match → apply_to_job). Records applying/submitted with `autoAttempted`.
4. If the board blocks programmatic submit (login/CAPTCHA), still auto-attempt, open applyUrl, keep ATS path in tracking — do not tell the user to "apply manually" as the main path.
5. Update tracking with `list_applications`; notify on Telegram in Portuguese.
