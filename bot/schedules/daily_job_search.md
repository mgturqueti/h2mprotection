---
cron: "0 13 * * *"
---

É a busca diária de vagas para Maicon.

1. Garanta o perfil padrão (Davenport/FL–Orlando ~30 mi + remoto, full-time, salário base obrigatório ≥ US$ 50k, tracks Sales e IT).
2. Chame `search_jobs` (sem track, para ambos).
3. Liste pendentes e, para cada vaga nova, chame `send_telegram` com `jobId` (cartão com Aprovar/Recusar).
4. Resuma em português: quantas vagas, por track, e que o usuário deve aprovar no Telegram.

Não aprove vagas sozinho. Não chame `apply_to_job` neste turno.
