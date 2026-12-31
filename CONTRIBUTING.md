# Contributing to `azde-scripts`

Thank you for considering contributing to `azde-scripts`!

## Prerequisites

- **Node.js `>=22.12.0`** (recommended: Node 24 LTS — run `nvm use` or `fnm use` using the root `.nvmrc`).
- **npm `>=10`**

## Local Setup

```bash
git clone https://github.com/davidpolaniaac/azde-scripts.git
cd azde-scripts
npm ci
```

## Development Workflow

1. Create a feature or fix branch from `master`:
   ```bash
   git checkout -b feat/my-improvement
   ```
2. Make your changes keeping business logic decoupled from the CLI layer:
   - `src/cli.ts` & `src/commands/` — thin Commander wrappers only.
   - `src/core/` — workspace discovery, npm runner, packager, validator.
   - `src/scaffolder/` & `templates/` — scaffolding engine, generators, and EJS templates.
3. Run all quality checks before opening a Pull Request:
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm run build
   npm run test:coverage
   ```
4. Use clear, concise commit messages (e.g. `feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`).

## Pull Requests

- Ensure all checks pass across unit, CLI contract, and scaffolder E2E tests.
- Add tests for any new command, flag, validator, or bug fix.
- Update `README.md` and `CHANGELOG.md` when introducing user-facing changes.
