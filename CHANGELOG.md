# Changelog

All notable changes to WhatTheIgnore are documented in this file. The project follows [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-07-15

### Added

- Local-only `.gitignore` analysis from the built-in sample, pasted rules and paths, a selected `.gitignore`, or a selected project folder.
- Repository-aware matching for root and nested `.gitignore` files, with decisive rules, source lines, and complete match timelines.
- Deterministic diagnostics for active, matched, unmatched, overridden, blocked-negation, broad, comment, and blank rules.
- Path-only sensitive-file checks and user-applied, undoable rule suggestions.
- Web Worker analysis with progress reporting and a 25,000-path safety limit.
- Searchable and filterable desktop and mobile interfaces, English and Simplified Chinese translations, and dark and light themes.
- Markdown and versioned JSON reports that exclude file contents and machine-specific absolute paths.
- Keyboard navigation, visible focus states, status text that does not rely on color, reduced-motion support, and screen-reader announcements.
- Unit, integration, Git compatibility, and Playwright end-to-end test suites.
- GitHub Actions workflows for continuous integration and GitHub Pages, Dependabot configuration, issue forms, and community health files.
