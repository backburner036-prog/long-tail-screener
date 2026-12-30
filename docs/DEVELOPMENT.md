# Development — long-tail-screener

Ekor Panjang — find and backtest overlooked tokenized stocks on Solana, compare issuers, and size positions

## Repository layout

Top-level entries in this repository:

- `.github`
- `.gitignore`
- `.oxlintrc.json`
- `AGENTS.md`
- `CHANGELOG.md`
- `CODE_OF_CONDUCT.md`
- `CONTRIBUTING.md`
- `FAQ.md`
- `README.md`
- `SECURITY.md`
- `docs`
- `index.html`
- `package-lock.json`
- `package.json`
- `public`
- `src`
- `tsconfig.app.json`
- `tsconfig.json`
- `tsconfig.node.json`
- `vite.config.ts`

## Stack

- Node.js (`package.json` present)
- Static HTML entry point present

## Checks

CI runs the following commands (taken from the workflow files in this repo):

No workflow run commands were found; follow the README and run the project checks manually before opening a pull request.

Run the same checks locally before pushing. A pull request should only be merged when CI is green.

## Documentation

- [README](../README.md)
- [FAQ](../FAQ.md)
- [Agent guide](../AGENTS.md)
- [Changelog](../CHANGELOG.md)

Architecture notes have not been split into a separate document yet; the layout above is the current source of truth.

## Safety

- Never commit secrets, tokens, private keys, or `.env` files.
- Keep changes small and describe how they were verified in the pull request.
