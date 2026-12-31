# azde-scripts

CLI and built-in scaffolder to create, compile, test, validate, and package **Azure DevOps Extensions** (Tasks, Gates, Pipeline Decorators, and Web Hubs).

[![CI](https://github.com/davidpolaniaac/azde-scripts/actions/workflows/ci.yml/badge.svg)](https://github.com/davidpolaniaac/azde-scripts/actions/workflows/ci.yml)
[![Version](https://img.shields.io/npm/v/azde-scripts.svg)](https://npmjs.org/package/azde-scripts)
[![Node](https://img.shields.io/node/v/azde-scripts.svg)](https://nodejs.org)
[![Downloads/week](https://img.shields.io/npm/dw/azde-scripts.svg)](https://npmjs.org/package/azde-scripts)
[![License: MIT](https://img.shields.io/npm/l/azde-scripts.svg)](./LICENSE)

## Requirements

- **Node.js `>= 22.12.0`** (Node 22 LTS, Node 24 LTS, Node 26 LTS)

## Installation

```bash
npm install -g azde-scripts
# or run without global installation
npx azde-scripts --help
```

Available CLI aliases: `azde-scripts`, `azde`.

## Commands

### `azde-scripts create [type]`

Generate a new Azure DevOps extension or add components (`extension`, `task`, `gate`, `decorator`, `website`).

```bash
# Interactive mode
azde-scripts create extension
azde-scripts create task
azde-scripts create gate
azde-scripts create decorator
azde-scripts create website

# Non-interactive mode (CI / automation)
azde-scripts create extension --id my-ext --name "My Extension" --description "Desc" --publisher acme --yes --skip-install
azde-scripts create task --id my-task --name "My Task" --description "Task desc" --author "Team" --yes
```

**Flags:**
- `-f, --force` — Overwrite existing files
- `-y, --yes` — Run non-interactively using provided flags and defaults
- `--skip-install` — Skip running `npm install` after scaffolding
- `--id <value>` — Component or extension ID (`kebab-case`)
- `--name <value>` — Friendly name
- `--description <value>` — Short description
- `--publisher <value>` — Publisher ID (for `extension`)
- `--author <value>` — Author name (for `task` or `gate`)

---

### `azde-scripts install [component]`

Run `npm install` (or a custom npm command) across `tasks` and `websites`, or a specific component directory.

```bash
azde-scripts install
azde-scripts install tasks
azde-scripts install tasks -c node_modules
azde-scripts install tasks -n run -s custom
```

**Flags:**
- `-c, --clean <value>` — Folder to remove before running npm
- `-n, --npm <value>` — Override the npm command (default: `i`)
- `-s, --script <value>` — Script name when overriding `-n` (default: `custom`)
- `-f, --force` — Force execution

---

### `azde-scripts build [component]`

Run `npm run build` across `tasks` and `websites`, or a specific component directory. Cleans the `outDir` configured in `tsconfig.json` before building unless `--no-clean` is passed.

```bash
azde-scripts build
azde-scripts build tasks
azde-scripts build tasks -c dist
azde-scripts build --no-clean
```

**Flags:**
- `-c, --clean <value>` — Folder to delete before building (default: `outDirConfig`)
- `--no-clean` — Skip cleaning before build
- `-f, --force` — Force execution

---

### `azde-scripts test [component]`

Run unit tests for the extension. Automatically delegates to the unified root Jest suite when components do not define local `test` scripts, while remaining compatible with legacy per-component `test` scripts.

```bash
azde-scripts test
azde-scripts test tasks
```

---

### `azde-scripts package [component]`

Copy task runtime assets (`icon.png`, `task.json`, `package.json`, `files`) into each task's `outDir` and install production-only dependencies (`npm install --omit=dev`).

```bash
azde-scripts package
azde-scripts package tasks
```

---

### `azde-scripts validate [dir]`

Audit an Azure DevOps extension before packaging: validates `vss-extension.json`, checks that referenced assets/icons/screenshots exist, detects duplicate task/gate UUIDs, and flags deprecated Azure Pipelines Node handlers (`Node`, `Node6`, `Node10`, `Node16`).

```bash
azde-scripts validate
azde-scripts validate ./my-extension --strict
```

**Flags:**
- `--strict` — Treat warnings as errors (non-zero exit code)

---

### `azde-scripts hello [name]`

Display information about `azde-scripts`.

```bash
azde-scripts hello David
azde-scripts hello -n David
```

## What's New in v3.0

See [CHANGELOG.md](./CHANGELOG.md) for full release notes:
- **Zero Yeoman / oclif bloat:** Replaced `yeoman-environment`, `generator-azure-devops-extension`, `oclif`, `fs-extra`, and `rimraf` with `commander`, `@clack/prompts`, `ejs`, and native Node.js APIs.
- **CLI compatibility & cleanup:** Commands and flags remain compatible across `azde-scripts` and `azde`, with new `test` and `validate` commands and non-interactive `--yes` flags. The legacy `pola-ext` binary alias has been removed in v3.0.
- **Modern Azure Pipelines templates:**
  - Tasks target **`Node24`** with **`Node20_1`** fallback, `azure-pipelines-task-lib` v5, zero per-task `devDependencies`, and separated `src/` + `tests/` directories.
  - Web hubs use **Dart `sass`**, **Webpack 5 Asset Modules**, `azure-devops-extension-sdk` v4 / `azure-devops-ui`, and starter React unit tests in `websites/tests/`.
  - Centralized root Jest 30 configuration, unified `static/images/` assets, MIT license consistency, `tfx-cli`, ESLint flat config, SonarQube v7 pipeline config, clean `.gitignore`, and POSIX paths in `vss-extension.json`.

## Development

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run test:coverage
```

## Contributing, Security & License

- Contributing guidelines: [CONTRIBUTING.md](./CONTRIBUTING.md)
- Security policy: [SECURITY.md](./SECURITY.md)
- License: [MIT](./LICENSE)
