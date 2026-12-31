# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-12-31

### Breaking Changes
- **Node.js requirement:** Minimum supported version is now **Node.js `>=22.12.0`** (Node 22 LTS, 24 LTS, 26 LTS).
- **Pure ESM:** Package migrated to native ESM (`"type": "module"`).
- **Binary cleanup:** Removed legacy `pola-ext` binary alias. Use `azde-scripts` or `azde`.
- **Yeoman & oclif removed:** Replaced `yeoman-environment`, `generator-azure-devops-extension`, and `@oclif/*` with `commander`, `@clack/prompts`, `ejs`, and native Node.js APIs.

### Added
- **Integrated scaffolder:** Built-in generators for `extension`, `task`, `gate`, `decorator`, and `website` with interactive (`@clack/prompts`) and non-interactive (`--yes`, `--skip-install`, `--id`, `--name`, `--description`, `--publisher`, `--author`) modes.
- **`azde test [component]`:** Unified test runner supporting both centralized root Jest and legacy per-component test scripts.
- **`azde validate`:** Audits `vss-extension.json`, verifies referenced files/icons/screenshots, detects duplicate task/gate UUIDs, and flags deprecated Azure Pipelines Node handlers (`Node`, `Node6`, `Node10`, `Node16`).
- **Modern extension templates:**
  - Tasks target **`Node24`** with **`Node20_1`** fallback, `azure-pipelines-task-lib` v5, zero per-task `devDependencies`, and separated `src/` + `tests/`.
  - Web hubs use Dart `sass`, Webpack 5 Asset Modules, `azure-devops-extension-sdk` v4, `azure-devops-ui`, and starter React tests in `websites/tests/`.
  - Unified root Jest 30 config (`tasks` + `websites`) with V8 coverage and SonarQube XML (`coverage/sonar-report.xml`).
  - Unified `static/images/` assets, MIT license consistency, updated `azure-pipelines.yml` (`NodeTool@0` 24.x + SonarQube v7), and clean `.gitignore`.
- **CI/CD & Open Source governance:** GitHub Actions matrix (Ubuntu/macOS/Windows × Node 22/24) with npm publishing + SLSA `--provenance`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, Dependabot, and Issue/PR templates.

### Fixed
- Fixed unawaited async `fs.readdir` callbacks in workspace command execution and proper error exit code propagation.
- Fixed `build` and `install` ignoring default/explicit `--clean` folder handling.
- Replaced deprecated `npm i --only=production` with `npm install --omit=dev` in `package`.
- Replaced broken `rimraf.sync` and `fs-extra` with native `node:fs` (`rmSync`, `cpSync`).
- Fixed `website` generator overwriting `files` in `vss-extension.json` when adding multiple hubs, and normalized all manifest paths to POSIX (`/`).

## [2.0.2] - 2023-10-18

- Previous oclif v3 + Yeoman v3 release.
