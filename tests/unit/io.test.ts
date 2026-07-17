import { describe, expect, it, vi } from 'vitest';

import {
  FileInputError,
  loadGitignoreFile,
  loadProjectDirectory,
  parsePastedPaths,
} from '../../src/core/io';

interface FakeFileResult {
  readonly file: File;
  readonly read: ReturnType<typeof vi.fn<() => Promise<ArrayBuffer>>>;
}

function fakeFile(path: string, content: string | readonly number[]): FakeFileResult {
  const bytes =
    typeof content === 'string' ? new TextEncoder().encode(content) : Uint8Array.from(content);
  const read = vi.fn<() => Promise<ArrayBuffer>>().mockResolvedValue(bytes.slice().buffer);
  const name = path.replaceAll('\\', '/').split('/').at(-1) ?? path;
  const file = {
    name,
    size: bytes.byteLength,
    type: '',
    webkitRelativePath: path,
    arrayBuffer: read,
  } as unknown as File;
  return { file, read };
}

describe('file and folder input', () => {
  it('normalizes pasted Windows paths, rejects traversal, and de-duplicates', () => {
    const result = parsePastedPaths(
      ['src\\index.ts', 'src/index.ts', '../outside.txt', '', '目录/文件.ts'].join('\n'),
    );

    expect(result.paths).toEqual(['src/index.ts', '目录/文件.ts']);
    expect(result.issues.map((issue) => issue.code)).toEqual(['duplicate-path', 'path-traversal']);
  });

  it('reads only root and nested .gitignore files from a selected folder', async () => {
    const rootIgnore = fakeFile('demo/.gitignore', 'dist/\n');
    const nestedIgnore = fakeFile('demo/packages/app/.gitignore', '*.log\n');
    const sourceFile = fakeFile('demo/src/index.ts', 'secret source contents');

    const result = await loadProjectDirectory([
      rootIgnore.file,
      nestedIgnore.file,
      sourceFile.file,
    ]);

    expect(result.projectName).toBe('demo');
    expect(result.paths).toEqual(['.gitignore', 'packages/app/.gitignore', 'src/index.ts']);
    expect(result.sources).toEqual([
      { path: '.gitignore', content: 'dist/\n' },
      { path: 'packages/app/.gitignore', content: '*.log\n' },
    ]);
    expect(rootIgnore.read).toHaveBeenCalledOnce();
    expect(nestedIgnore.read).toHaveBeenCalledOnce();
    expect(sourceFile.read).not.toHaveBeenCalled();
  });

  it('stops at the configured path limit without reading later files', async () => {
    const first = fakeFile('demo/a.txt', 'a');
    const second = fakeFile('demo/.gitignore', '*.tmp\n');
    const beyondLimit = fakeFile('demo/nested/.gitignore', 'build/\n');

    const result = await loadProjectDirectory([first.file, second.file, beyondLimit.file], {
      maxPaths: 2,
    });

    expect(result.truncated).toBe(true);
    expect(result.paths).toHaveLength(2);
    expect(result.issues.map((issue) => issue.code)).toContain('path-limit-exceeded');
    expect(beyondLimit.read).not.toHaveBeenCalled();
  });

  it('counts inferred parent directories toward the path limit', async () => {
    const first = fakeFile('demo/a/b.txt', 'a');
    const beyondTreeLimit = fakeFile('demo/c/.gitignore', '*.tmp\n');

    const result = await loadProjectDirectory([first.file, beyondTreeLimit.file], {
      maxPaths: 3,
    });

    expect(result.truncated).toBe(true);
    expect(result.paths).toEqual(['a/b.txt']);
    expect(result.issues.map((issue) => issue.code)).toContain('path-limit-exceeded');
    expect(beyondTreeLimit.read).not.toHaveBeenCalled();
  });

  it('yields to the event loop while scanning a large path-only folder', async () => {
    vi.useFakeTimers();
    try {
      const files = Array.from(
        { length: 501 },
        (_, index) => fakeFile(`demo/file-${String(index)}.txt`, '').file,
      );
      const onProgress = vi.fn();
      let settled = false;
      const loading = loadProjectDirectory(files, { onProgress });
      void loading.then(() => {
        settled = true;
      });

      await Promise.resolve();
      expect(settled).toBe(false);
      expect(onProgress).toHaveBeenCalledTimes(500);

      await vi.runAllTimersAsync();
      const result = await loading;
      expect(result.paths).toHaveLength(501);
      expect(onProgress).toHaveBeenCalledTimes(501);
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects a non-.gitignore selection without reading it', async () => {
    const selected = fakeFile('rules.txt', 'dist/\n');

    await expect(loadGitignoreFile(selected.file)).rejects.toBeInstanceOf(FileInputError);
    expect(selected.read).not.toHaveBeenCalled();
  });

  it('rejects binary and invalid UTF-8 .gitignore files', async () => {
    const binary = fakeFile('.gitignore', [0, 1, 2]);
    const invalidUtf8 = fakeFile('.gitignore', [0xc3, 0x28]);

    await expect(loadGitignoreFile(binary.file)).rejects.toMatchObject({
      issues: [expect.objectContaining({ code: 'binary-gitignore' })],
    });
    await expect(loadGitignoreFile(invalidUtf8.file)).rejects.toMatchObject({
      issues: [expect.objectContaining({ code: 'invalid-encoding' })],
    });
  });
});
