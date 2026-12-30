# AGENTS.md — instructions for AI agents and bots

You are working in **Ekor Panjang (Long Tail Screener)** (`long-tail-screener`), an open project by AKAS
(Aksara Labs).

## What this is

Web app to find and backtest overlooked tokenized stocks on Solana, compare issuers, and size positions. Superteam Long Tail Hackathon Track 4.

## Hard rules

- Research/backtest tool, not financial advice. Backtests do not predict future returns; never connect a wallet with funds you cannot afford to lose.
- Never ask the user to paste passwords, private keys, API keys, or tokens
  into chat. Secrets go in a local `.env` or the platform secret store only.
- Never commit secrets or personal data. Check `git status` before pushing.
- Do not invent features, demos, users, or metrics. If the README does not
  say it, do not claim it.
- Keep the licence, sponsor/credit lines, and safety warnings intact.

## Verify before you claim done

```bash
npm ci && npm test
```

CI (`.github/workflows/ci.yml`) must be green on the pull request. Report
what you actually ran and what it printed; do not claim tests passed if you
did not run them.
