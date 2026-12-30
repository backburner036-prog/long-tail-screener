# Contributing to Ekor Panjang (Long Tail Screener)

Thanks for looking. This is a small open project by AKAS (Aksara Labs).

## Ground rules

- Read `README.md` first; it is the source of truth for what this project is.
- Research/backtest tool, not financial advice. Backtests do not predict future returns; never connect a wallet with funds you cannot afford to lose.
- Never commit secrets, tokens, keys, `.env` files, or personal data.
- Keep changes small and explain why in the pull request description.

## Before you open a pull request

Run the project check and make sure it passes:

```bash
npm ci && npm test
```

CI runs the same smoke/test path on every pull request. A red CI means the
change is not ready to merge yet.
