import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    // Telegram Bot API + webhook secret_token verification
    secretNames: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET"],
    // Cursor hosting blocks undeclared HTTPS hosts. job-search.ts currently
    // fetches remotive.com; include major boards for upcoming/live search.
    egressDomains: [
      "api.telegram.org",
      "remotive.com",
      "www.remotive.com",
      "remoteok.com",
      "www.remoteok.com",
      "arbeitnow.com",
      "www.arbeitnow.com",
      "indeed.com",
      "www.indeed.com",
      "rss.indeed.com",
      "linkedin.com",
      "www.linkedin.com",
      "api.linkedin.com",
      "www.linkedin.cn",
      "ziprecruiter.com",
      "www.ziprecruiter.com",
      "api.ziprecruiter.com",
      "glassdoor.com",
      "www.glassdoor.com",
      "dice.com",
      "www.dice.com",
    ],
  },
});
