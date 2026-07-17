/// <reference types="node" />
// @vitest-environment node

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { analyzeProject, normalizeProjectPath } from '../../src/core';
import { matcherCases, sourcesForCase } from '../fixtures/matcher-cases';

const compatibilityCases = matcherCases.filter((testCase) => testCase.compatibility !== false);
const temporaryRepositories = new Set<string>();
const gitProbe = spawnSync('git', ['--version'], { encoding: 'utf8' });

afterEach(() => {
  for (const repository of temporaryRepositories) {
    rmSync(repository, { recursive: true, force: true });
  }
  temporaryRepositories.clear();
});

describe.skipIf(gitProbe.status !== 0)('Git compatibility', () => {
  it('contains at least sixty Git-backed cases', () => {
    expect(compatibilityCases.length).toBeGreaterThanOrEqual(60);
  });

  it.each(compatibilityCases)('$name', (testCase) => {
    const repository = createRepository(testCase.path, sourcesForCase(testCase));
    const normalizedPath = normalizeProjectPath(testCase.path);
    const engine = analyzeProject({
      sources: sourcesForCase(testCase),
      paths: [testCase.path],
      now: 0,
    });
    const enginePath = engine.paths.find((path) => path.path === normalizedPath);
    const baseline = gitCheckIgnore(repository, normalizedPath);

    expect(enginePath, `engine omitted ${normalizedPath}`).toBeDefined();
    expect(enginePath?.ignored, baseline.output).toBe(baseline.ignored);
    expect(baseline.ignored).toBe(testCase.ignored);
  });
});

function createRepository(targetPath: string, sources: ReturnType<typeof sourcesForCase>): string {
  const repository = mkdtempSync(join(tmpdir(), 'what-the-ignore-git-'));
  temporaryRepositories.add(repository);
  execFileSync('git', ['init', '--quiet'], { cwd: repository, stdio: 'ignore' });
  execFileSync('git', ['config', 'core.ignoreCase', 'false'], {
    cwd: repository,
    stdio: 'ignore',
  });

  for (const source of sources) {
    const file = join(repository, ...normalizeProjectPath(source.path).split('/'));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, source.content, 'utf8');
  }

  const normalizedTarget = normalizeProjectPath(targetPath);
  const target = join(repository, ...normalizedTarget.replace(/\/$/u, '').split('/'));
  if (normalizedTarget.endsWith('/')) {
    mkdirSync(target, { recursive: true });
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, 'fixture\n', 'utf8');
  }

  return repository;
}

function gitCheckIgnore(
  repository: string,
  path: string,
): { readonly ignored: boolean; readonly output: string } {
  const result = spawnSync(
    'git',
    ['check-ignore', '-v', '--no-index', '--', path.replace(/\/$/u, '')],
    { cwd: repository, encoding: 'utf8' },
  );
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`git check-ignore failed (${String(result.status)}): ${result.stderr}`);
  }

  const output = result.stdout.trimEnd();
  if (output.length === 0) {
    return { ignored: false, output: '(git reported no matching ignore rule)' };
  }

  const metadata = output.slice(0, output.indexOf('\t'));
  const patternMatch = /:\d+:(.*)$/u.exec(metadata);
  const pattern = patternMatch?.[1] ?? '';
  return {
    ignored: !pattern.startsWith('!'),
    output,
  };
}
