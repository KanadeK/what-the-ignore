/// <reference types="node" />

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from '@playwright/test';

test('production build emits GitHub Pages base-prefixed assets', () => {
  test.setTimeout(120_000);
  const npmCli = process.env.npm_execpath;
  if (npmCli === undefined) {
    throw new Error('npm_execpath is required to verify the production build.');
  }
  execFileSync(process.execPath, [npmCli, 'run', 'build'], {
    cwd: process.cwd(),
    stdio: 'pipe',
  });

  const html = readFileSync(resolve(process.cwd(), 'dist/index.html'), 'utf8');
  expect(html).toMatch(/(?:src|href)="\/what-the-ignore\/assets\//u);
  expect(html).not.toMatch(/(?:src|href)="\/assets\//u);
});
