# Contributing to WhatTheIgnore

Thanks for improving WhatTheIgnore. Contributions should preserve its central promise: explain `.gitignore` behavior without sending a user's project data anywhere.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities through the process in [SECURITY.md](SECURITY.md), not through a public issue.

## Before you start

- Search existing issues before opening a new bug report or feature request.
- For a matching bug, prepare a minimal sanitized rule set and path list. Include the output of `git check-ignore -v --no-index <path>` when possible.
- Discuss large architectural or privacy-sensitive changes in an issue before investing in an implementation.
- Never attach private repository trees, secrets, `.env` values, or machine-specific absolute paths.

## Development setup

Requirements:

- Node.js 24.18.0 (the current Node 24 LTS used by CI)
- npm, using the committed `package-lock.json`
- Git, used by compatibility tests as the behavioral baseline
- Chromium for Playwright tests

```bash
npm ci
npx playwright install chromium
npm run dev
```

The development server uses `/`. Production builds use `/what-the-ignore/`, matching the GitHub Pages project URL.

## Making a change

1. Create a focused branch from `main`.
2. Keep matching logic in the core modules and off the UI thread for directory-scale analysis.
3. Put every user-facing string in both language resources.
4. Add or update tests. Matching changes need a real Git compatibility case, not only an internal expected value.
5. Preserve user input after recoverable errors and avoid storing rules or paths in `localStorage`.
6. Update documentation when behavior, commands, report fields, or limitations change.

## Required checks

Run the same core checks as CI:

```bash
npm run verify
npm run test:git
npm run test:e2e
```

`npm run verify` currently delegates to `npm run check`; Playwright E2E remains a separate gate.

Useful focused commands:

```bash
npm run check
npm run test
npm run test:coverage
npm run lint
npm run format:check
npm run typecheck
npm run build
```

Run `npm audit` and assess findings before proposing dependency changes. Do not use a force fix that introduces breaking upgrades merely to remove a warning.

## Pull requests

Keep pull requests small enough to review and describe:

- the user problem and solution;
- privacy, accessibility, worker, and Git compatibility implications;
- exact verification commands and results;
- sanitized screenshots for visible interface changes; and
- linked issues where applicable.

Maintainers may ask for a smaller reproduction, additional Git baselines, or an update to the [JSON report schema documentation](docs/report-schema.md).

## Style

Use strict TypeScript and the repository's ESLint and Prettier configuration. Avoid disabling checks to hide a problem. Prefer clear modules and deterministic functions over large components or implicit shared state.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
