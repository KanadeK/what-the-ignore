# JSON report schema

WhatTheIgnore can export its analysis as a versioned JSON document. The machine-readable definition is [`report.schema.json`](report.schema.json).

## Contract and versioning

Every report starts with:

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-07-15T08:00:00.000Z"
}
```

Consumers should inspect `schemaVersion` before processing a report. The version follows semantic versioning:

- a major change can remove or reinterpret fields;
- a minor change can add fields or enum members; and
- a patch change clarifies the contract without changing its shape.

Consumers should ignore unknown fields and handle unknown enum values defensively. Human-readable `message`, `reason`, and `explanation` text can improve between patch releases and should not be used as an identifier. Use codes, IDs, source paths, and line numbers instead.

## Privacy properties

- File contents are never included.
- Source entries contain the repository-relative path to each `.gitignore`, not its complete content.
- Rules necessarily contain the individual ignore pattern in `raw` and `pattern`; exporting is an explicit user action.
- An optional top-level `project` contains only a sanitized root directory basename, never an absolute path. It is omitted unless the user chooses to include it.
- All exported path and source fields use repository-relative `/`-separated values.
- Rejected absolute-path inputs are redacted in `inputIssues[].input`; reports do not preserve machine-specific absolute paths.

## Top-level fields

| Field           | Type             | Meaning                                                     |
| --------------- | ---------------- | ----------------------------------------------------------- |
| `schemaVersion` | `"1.0.0"`        | Version of this export contract                             |
| `generatedAt`   | ISO 8601 string  | UTC time at which analysis was produced                     |
| `project`       | string, optional | Sanitized selected-root basename, included only by opt-in   |
| `summary`       | object           | Aggregate path, rule, source, and warning counts            |
| `sources`       | array            | Discovered `.gitignore` sources without their file contents |
| `rules`         | array            | Parsed rules and their diagnostics                          |
| `paths`         | array            | Structured analysis for explicit and inferred paths         |
| `warnings`      | array            | Report-wide diagnostic warnings                             |
| `inputIssues`   | array            | Rejected, normalized, or duplicate input issues             |

Array order is deterministic for identical normalized input and clock. IDs are stable within one analysis result but should be treated as opaque strings.

## Summary

`summary` contains non-negative integer counts:

| Field               | Meaning                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `pathCount`         | All analyzed explicit and inferred paths                                                       |
| `explicitPathCount` | Paths supplied or selected by the user                                                         |
| `inferredPathCount` | Parent directories added to construct the repository tree                                      |
| `ignoredCount`      | Paths whose final state is ignored                                                             |
| `trackedCount`      | Paths whose final state is not ignored; this means “not ignored,” not “known to the Git index” |
| `warningCount`      | Report-wide warning count                                                                      |
| `sourceCount`       | Analyzed `.gitignore` source count                                                             |
| `ruleCount`         | Parsed line count across all sources, including comments and blanks                            |

## Sources and rules

A source contains `path`, its repository-relative `directory` (an empty string for the root), and the ordered `ruleIds` originating from it.

Each rule contains:

- identity and location: `id`, `source`, `sourceDirectory`, and one-based `line`;
- parsed text: `raw`, `pattern`, and `kind` (`pattern`, `comment`, or `blank`);
- parsed flags: `negated`, `directoryOnly`, `anchored`, `containsSlash`, `trailingSpaceCount`, and `escapedTrailingSpace`;
- diagnostics: principal `status`, additive `statuses`, `matchCount`, `decisiveCount`, `blockedCount`, and `affectedPaths`.

Rule status values are `Active`, `Matched`, `Unmatched`, `Overridden`, `Blocked negation`, `Broad rule`, `Comment`, and `Blank`. `status` is the principal compact-list state. `statuses` preserves additive information—for example, broadness alongside a lifecycle state. “Unmatched” means only that the rule did not match the current input tree; it is not automatically an error.

## Paths and matched rules

Each path entry contains:

| Field                     | Meaning                                                        |
| ------------------------- | -------------------------------------------------------------- |
| `path`                    | Normalized repository-relative path                            |
| `kind`                    | `file` or `directory`                                          |
| `inferred`                | Whether the directory was synthesized from a child path        |
| `ignored`                 | Final ignore state                                             |
| `decisiveRule`            | Final `RuleReference`, or `null` when no rule decided the path |
| `matchedRules`            | Ordered match timeline                                         |
| `ruleSource` / `ruleLine` | Convenience location of the decisive rule, or `null`           |
| `explanation`             | Human-readable final-state explanation                         |
| `warnings`                | Warnings associated with this path                             |

A `RuleReference` contains `id`, `source`, `line`, `raw`, `pattern`, and `negated`. Each timeline item adds:

- `stateAfter`: `ignored` or `tracked` after applying the rule;
- `decisive`: whether this is the final deciding rule;
- `blocked`: whether an attempted negation could not restore the path; and
- `explanation`: a human-readable description of that transition.

Here, `tracked` means “not ignored by the analyzed rules.” WhatTheIgnore v0.1.0 does not inspect the real Git index.

## Warnings

Warnings use a stable `code`:

- `blocked-negation`
- `broad-rule`
- `sensitive-path-unignored`
- `sensitive-path-reincluded`

Each warning also contains an opaque `id`, `severity` (`warning` or `info`), display `message`, detailed `reason`, affected repository-relative `paths`, nullable `source` and `line`, and nullable `suggestedRule` and `suggestedSource`.

Sensitive-path warnings are based only on names and relative paths. They never inspect file contents.

## Input issues

Each issue has `code`, sanitized `input`, and a human-readable `message`. Codes are:

- `absolute-path`
- `path-traversal`
- `empty-path`
- `invalid-path`
- `duplicate-path`
- `invalid-source-path`
- `duplicate-source`

Issues describe how input normalization handled a value; they do not necessarily make the complete analysis unusable.

## Example

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-07-15T08:00:00.000Z",
  "project": "example-project",
  "summary": {
    "pathCount": 1,
    "explicitPathCount": 1,
    "inferredPathCount": 0,
    "ignoredCount": 1,
    "trackedCount": 0,
    "warningCount": 0,
    "sourceCount": 1,
    "ruleCount": 1
  },
  "sources": [
    {
      "path": ".gitignore",
      "directory": "",
      "ruleIds": [".gitignore:1"]
    }
  ],
  "rules": [
    {
      "id": ".gitignore:1",
      "source": ".gitignore",
      "sourceDirectory": "",
      "line": 1,
      "raw": "*.log",
      "pattern": "*.log",
      "kind": "pattern",
      "negated": false,
      "directoryOnly": false,
      "anchored": false,
      "containsSlash": false,
      "trailingSpaceCount": 0,
      "escapedTrailingSpace": false,
      "status": "Active",
      "statuses": ["Active", "Matched"],
      "matchCount": 1,
      "decisiveCount": 1,
      "blockedCount": 0,
      "affectedPaths": ["debug.log"]
    }
  ],
  "paths": [
    {
      "path": "debug.log",
      "kind": "file",
      "inferred": false,
      "ignored": true,
      "decisiveRule": {
        "id": ".gitignore:1",
        "source": ".gitignore",
        "line": 1,
        "raw": "*.log",
        "pattern": "*.log",
        "negated": false
      },
      "matchedRules": [
        {
          "id": ".gitignore:1",
          "source": ".gitignore",
          "line": 1,
          "raw": "*.log",
          "pattern": "*.log",
          "negated": false,
          "stateAfter": "ignored",
          "decisive": true,
          "blocked": false,
          "explanation": "This rule changed the path to ignored."
        }
      ],
      "ruleSource": ".gitignore",
      "ruleLine": 1,
      "explanation": "Ignored by `*.log` in .gitignore:1.",
      "warnings": []
    }
  ],
  "warnings": [],
  "inputIssues": []
}
```
