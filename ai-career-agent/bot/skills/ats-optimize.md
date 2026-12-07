---
description: Use after a job is approved to ATS-tune the Sales or IT resume toward the posting.
---

# ATS optimize

1. Verify the job is `approved` (Telegram callback or `decide_job`).
2. Call `optimize_resume` with that `jobId` (tool refuses if not approved).
3. Prefer the resume track matching the job (`sales` vs `it`) — uses stored resumes in `host.kv`.
4. Report match before/after in Portuguese; aim for ~95% keyword overlap.
5. Portal happy path: after approve + ATS, call `apply_to_job` with `optimizedResumePath` (auto-attempt). Do not leave the user on “apply manually”.
