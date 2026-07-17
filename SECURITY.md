# Security Policy

WhatTheIgnore is designed to analyze paths and `.gitignore` rules entirely in the browser. Security reports that could break that promise are especially important.

## Supported versions

| Version          | Security updates |
| ---------------- | ---------------- |
| 0.1.x            | Supported        |
| Earlier versions | Not supported    |

When enabled, the hosted demo reflects the latest successful GitHub Pages workflow deployment. Reproduce against the current version when it is safe to do so.

## Report a vulnerability

Use [GitHub private vulnerability reporting](https://github.com/KanadeK/what-the-ignore/security/advisories/new). Do not open a public issue for a suspected vulnerability and do not include real secrets, private file trees, or confidential `.gitignore` content in a report.

Include, when safely available:

- the affected version or commit;
- a minimal sanitized reproduction;
- the security and privacy impact;
- affected browsers and operating systems; and
- any suggested mitigation.

You should receive an acknowledgment within three business days, an initial assessment within seven business days, and at least weekly updates while a confirmed issue is being resolved. These are response targets rather than guarantees.

## Particularly relevant reports

- Any unexpected upload or network transmission of selected paths or rule content
- Reading file contents other than `.gitignore` files selected by the user
- Persisting rules, paths, or reports without explicit user action
- Script injection through filenames, rules, errors, or exported reports
- Directory traversal or disclosure of machine-specific absolute paths
- Dependency or build-chain vulnerabilities that affect the published application

The application intentionally does not provide a backend, account system, or server-side storage. Availability problems in GitHub Pages itself and vulnerabilities that require a modified local build without affecting distributed code are generally outside this project's scope.

## Disclosure

Please allow time for a fix and coordinated disclosure. Confirmed vulnerabilities will be documented with impact, affected versions, and remediation when a fixed release is available.
