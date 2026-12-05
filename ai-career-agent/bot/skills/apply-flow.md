---
description: Use for the gated apply flow after explicit job approval and resume optimization.
---

# Apply flow

1. Hard gate: `apply_to_job` must refuse unless the job is approved in `host.kv`.
2. Run `optimize_resume` first when possible; pass `optimizedResumePath` into `apply_to_job`.
3. v1 records a queued/assisted application and returns the job URL — full browser login walls are out of scope.
4. Update tracking with `list_applications` (`update` status / nextSteps).
5. Notify the user on Telegram in Portuguese with status and next steps.
