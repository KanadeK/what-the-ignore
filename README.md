[English](README.md) · [简体中文](README.zh-CN.md)

# WhatTheIgnore

> See exactly why Git ignores a file.

[![CI](https://github.com/KanadeK/what-the-ignore/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/what-the-ignore/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/KanadeK/what-the-ignore/actions/workflows/pages.yml/badge.svg)](https://github.com/KanadeK/what-the-ignore/actions/workflows/pages.yml)
[![MIT License](https://img.shields.io/github/license/KanadeK/what-the-ignore)](LICENSE)

**Demo:** [kanadek.github.io/what-the-ignore](https://kanadek.github.io/what-the-ignore/)

WhatTheIgnore is a local-first visual debugger for `.gitignore`. It shows every rule a path matched, the source file and line that made the final decision, and why an attempted negation may be blocked, without uploading your project.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/screenshot-light.png">
  <img src="docs/assets/screenshot-dark.png" alt="WhatTheIgnore three-panel interface with a blocked negation selected" width="1440">
</picture>

## Why WhatTheIgnore?

Git's ignore rules are compact, but their combined behavior is not always obvious. A path can match several rules, nested `.gitignore` files change the scope, and `!keep.ts` cannot re-include a file while its parent directory remains ignored.

WhatTheIgnore turns that evaluation into an inspectable timeline. It helps answer:

- Which `.gitignore` and line matched this path?
- Which rule made the final decision?
- What changed after I edited a rule?
- Which rules are unmatched in the current tree or overridden later?
- Is a negation blocked by an ignored parent directory?
- Are sensitive-looking paths such as `.env.local` currently exposed?

The goal is useful, Git-grounded debugging, not a claim of perfect equivalence for every Git implementation and environment.

## Features

- **Four input paths:** start with an interactive sample, paste rules and relative paths, select one `.gitignore`, or select a local project folder in supported browsers.
- **Repository-aware explanations:** inspect decisive rules, source files, line numbers, human-readable explanations, and the full match timeline for each path.
- **Nested rule support:** evaluate root and nested `.gitignore` files relative to their own directories.
- **Deterministic diagnostics:** distinguish Active, Matched, Unmatched, Overridden, Blocked negation, Broad rule, Comment, and Blank states.
- **Actionable suggestions:** review the reason and affected paths before applying a suggested rule; see the impact count and undo the change.
- **Safe path handling:** normalize Windows and Unix separators, de-duplicate paths, reject traversal outside the selected root, and cap folder analysis at 25,000 paths.
- **Responsive analysis:** run directory-scale work in a Web Worker with progress and recoverable errors.
- **Focused file explorer:** search, filter by ignore state or warning state, expand the tree, and filter files by a selected rule.
- **Portable reports:** copy or download the updated `.gitignore`, or export Markdown and versioned JSON reports.
- **Accessible interface:** keyboard navigation, visible focus, semantic labels, text-backed statuses, screen-reader progress announcements, and reduced-motion support.
- **Bilingual and themeable:** English and Simplified Chinese, plus dark and light themes with saved interface preferences.

## Privacy

**Your files never leave this browser.** WhatTheIgnore has no backend, accounts, analytics, advertising, or tracking code.

- Folder analysis reads relative paths and the contents of `.gitignore` files only. It does not read other project files.
- Core analysis runs locally after the application has loaded and does not require network access.
- Reports contain no file contents or machine-specific absolute paths. Including the selected root directory name is opt-in.
- `localStorage` is used only for language, theme, and interface preferences. Rules and file paths are not saved by default.

As with any web application, inspect the code and use a local build when working with unusually sensitive repository metadata.

## How it works

1. Load the sample or provide `.gitignore` text and a set of repository-relative paths.
2. The input layer normalizes separators, removes duplicates, rejects `..` traversal, and discovers nested `.gitignore` files when a folder is selected.
3. A repository-aware adapter evaluates the rules in source order and directory scope. Folder-scale analysis runs in a Web Worker.
4. The interface derives final states, match timelines, diagnostics, suggestions, and exportable reports from the structured result.

No AI is used for rule decisions or diagnostics.

## Supported `.gitignore` behavior

v0.1.0 analyzes `.gitignore` files inside the selected repository and covers the behavior most often needed for debugging:

| Area       | Behavior                                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| Lines      | Blank lines, comments, escaped `\#` and `\!`, negation with `!`, and trailing or escaped spaces                  |
| Patterns   | `*`, `?`, character ranges, `**`, directory-only patterns, and patterns with or without slashes                  |
| Scope      | Root-anchored patterns, root and nested `.gitignore` files, with nested rules relative to their source directory |
| Resolution | Multiple matches in order, last effective match wins, and decisive-rule attribution                              |
| Negation   | Re-inclusion rules and the Git restriction that a file cannot be restored while a parent directory is excluded   |
| Paths      | Unix and Windows separators, Unicode names, duplicate removal, and rejection of parent traversal                 |

Compatibility tests create temporary repositories and compare representative cases with `git check-ignore -v --no-index`. Git remains the authority; if a result is important to a commit, verify it in the real repository:

```bash
git check-ignore -v path/to/file
```

## Known limitations

- v0.1.0 reads repository `.gitignore` files only. It does not automatically read a user's global excludes file or `.git/info/exclude`.
- The browser does not inspect the real Git index, so WhatTheIgnore cannot know whether a path is already tracked. `.gitignore` does not untrack existing files. Use `git rm --cached <path>` when that is your intended change.
- Analysis reflects the provided path snapshot; it does not continuously watch the local folder for filesystem changes.
- Folder selection depends on browser directory-picker support. Paste mode and individual `.gitignore` selection remain available when it is missing.
- A single analysis is limited to 25,000 paths to keep the page responsive.
- Filesystem metadata such as symlink targets, permissions, and file contents is intentionally outside the analysis model.
- Matching is deterministic and case-sensitive. The compatibility baseline is Git on Ubuntu with `core.ignoreCase=false`; case-insensitive repository or filesystem settings can differ.
- A malformed pattern remains visible for diagnosis but is treated as non-matching if the maintained parser dependency rejects it.
- Other Git configuration and platform-specific filesystem behavior can affect unusual cases. Confirm release-critical results with `git check-ignore -v <path>`.

## Local development

Prerequisites: Node.js 24.18.0 (Node 24 LTS), npm, and Git.

```bash
git clone https://github.com/KanadeK/what-the-ignore.git
cd what-the-ignore
npm ci
npm run dev
```

Vite serves development at `/`. To install the browser used by the end-to-end suite:

```bash
npx playwright install chromium
```

## Testing

| Command                 | Purpose                                                                        |
| ----------------------- | ------------------------------------------------------------------------------ |
| `npm run check`         | Lint, formatting check, strict type-check, Vitest suites, and production build |
| `npm run verify`        | Alias for `npm run check`; Playwright E2E remains a separate command           |
| `npm run test`          | Unit and integration tests                                                     |
| `npm run test:git`      | Focused compatibility tests against the installed Git executable               |
| `npm run test:coverage` | Vitest coverage report                                                         |
| `npm run test:e2e`      | Playwright desktop and mobile end-to-end suites                                |
| `npm run lint`          | ESLint                                                                         |
| `npm run format:check`  | Prettier verification                                                          |
| `npm run typecheck`     | TypeScript project checks                                                      |
| `npm run build`         | Type-check and create the production bundle                                    |

Git compatibility tests require `git` on `PATH`. Playwright tests require Chromium; CI installs it with its Linux system dependencies.

## Deployment

Production builds use the `/what-the-ignore/` base path required by the project Pages URL:

```bash
npm run build
npm run preview
```

The output is written to `dist/`. The included [Pages workflow](.github/workflows/pages.yml) builds and deploys that directory on pushes to `main` or a manual dispatch. In repository settings, choose **GitHub Actions** as the Pages source. The workflow uses the `github-pages` environment and the minimum `pages` and `id-token` deployment permissions.

No deployment is performed by the build command itself.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, testing, privacy, and pull-request expectations. Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md), and vulnerabilities should follow [SECURITY.md](SECURITY.md).

The exported JSON contract is documented in [docs/report-schema.md](docs/report-schema.md).

## Roadmap

The following are candidates for releases after v0.1.0, not current features or commitments:

- Optional comparison with additional Git exclusion sources
- An explicit tracked-file input or safe Git-index companion workflow
- More shareable, privacy-reviewed report views
- Additional languages and larger compatibility fixture sets

Feature proposals are welcome when they preserve the local-only model.

## License

WhatTheIgnore is available under the [MIT License](LICENSE).
