/// <reference types="node" />

import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import {
  mobileViewport,
  openSample,
  pathRow,
  selectPath,
  waitForAnalysis,
  whyPanel,
} from './helpers';

test.describe('WhatTheIgnore acceptance', () => {
  test('loads the teaching sample on the home page', async ({ page }) => {
    await openSample(page);

    await expect(
      page.getByText('Your files never leave this browser.', { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Rules', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Files', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Why?', level: 2 })).toBeVisible();
    await expect(page.getByLabel('Analysis summary')).toContainText('22');
    await expect(page.locator('.rules-panel textarea')).toContainText('node_modules/');
    await expect(whyPanel(page).locator('.path-title-block code')).toHaveText(
      'src/generated/keep.ts',
    );
  });

  test('.env.local shows its decisive pattern and line', async ({ page }) => {
    await openSample(page);
    await selectPath(page, '.env.local');

    const why = whyPanel(page);
    await expect(why.locator('.result-badge')).toHaveText('Ignored');
    await expect(why.locator('.decision-rule')).toHaveText('.env*');
    await expect(why.locator('.decision-meta')).toContainText('.gitignore');
    await expect(why.locator('.decision-meta')).toContainText('15');
  });

  test('important.log shows the negation restoration timeline', async ({ page }) => {
    await openSample(page);
    await selectPath(page, 'important.log');

    const why = whyPanel(page);
    await expect(why.locator('.result-badge')).toHaveText('Tracked');
    await expect(why.locator('.decision-rule')).toHaveText('!important.log');
    await expect(why.locator('.decision-meta')).toContainText('14');
    const positive = why.locator('.match-timeline li').filter({ hasText: '*.log' });
    const negation = why.locator('.match-timeline li').filter({ hasText: '!important.log' });
    await expect(positive).toHaveCount(1);
    await expect(positive).toContainText('Ignored');
    await expect(negation).toHaveCount(1);
    await expect(negation).toContainText('Decisive');
    await expect(negation).toContainText('Tracked');
  });

  test('src/generated/keep.ts explains the blocked parent negation', async ({ page }) => {
    await openSample(page);

    const why = whyPanel(page);
    await expect(why.locator('.path-title-block code')).toHaveText('src/generated/keep.ts');
    await expect(why.locator('.result-badge')).toHaveText('Ignored');
    await expect(why.locator('.decision-rule')).toHaveText('src/generated/');
    await expect(why.locator('.decision-meta')).toContainText('18');
    const blocked = why.locator('.match-timeline li').filter({ hasText: '!src/generated/keep.ts' });
    await expect(blocked).toHaveCount(1);
    await expect(blocked).toContainText('Blocked by parent');
    await expect(why.getByText('!src/generated/', { exact: true })).toBeVisible();
  });

  test('editing rules recalculates the selected path immediately', async ({ page }) => {
    await openSample(page);

    const editor = page.locator('.rules-panel textarea');
    const current = await editor.inputValue();
    await editor.fill(`${current}\n!src/generated/\n!src/generated/keep.ts\n`);

    await expect(whyPanel(page).locator('.result-badge')).toHaveText('Tracked');
    await expect(whyPanel(page).locator('.decision-rule')).toHaveText('!src/generated/keep.ts');
    await expect(page.locator('.analysis-state')).toContainText('Analysis complete');
  });

  test('search and status filters narrow the file tree', async ({ page }) => {
    await openSample(page);

    const search = page.getByRole('searchbox', { name: 'Search project paths' });
    await search.fill('.env.local');
    await expect(pathRow(page, '.env.local')).toBeVisible();
    await expect(pathRow(page, 'debug.log')).toHaveCount(0);

    await search.fill('');
    const filters = page.getByRole('group', { name: 'Path status filters' });
    await filters.getByRole('button', { name: 'Ignored', exact: true }).click();
    await expect(pathRow(page, 'debug.log')).toBeVisible();
    await expect(pathRow(page, 'important.log')).toHaveCount(0);
  });

  test('downloads a real Markdown report', async ({ page }) => {
    await openSample(page);
    await page.getByRole('button', { name: 'Export report' }).click();
    const dialog = page.getByRole('dialog', { name: 'Export' });
    await expect(dialog).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: /Download Markdown/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('what-the-ignore-report.md');
    const downloadedPath = await download.path();
    const report = await readFile(downloadedPath, 'utf8');
    expect(report).toContain('# WhatTheIgnore report');
    expect(report).toContain('## Blocked negations');
    expect(report).toContain('`.gitignore` line 19');
  });

  test('switches the complete workbench to Simplified Chinese', async ({ page }) => {
    await openSample(page);

    await page.getByRole('combobox', { name: 'Choose language' }).selectOption('zh-CN');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('heading', { name: '规则', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: '文件', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: '为什么？', level: 2 })).toBeVisible();
    await expect(page.getByRole('button', { name: '导出报告' })).toBeVisible();
    await expect(page.getByText('你的文件不会离开当前浏览器。', { exact: true })).toBeVisible();
  });

  test('mobile tabs expose each workbench panel without horizontal overflow', async ({ page }) => {
    await page.setViewportSize(mobileViewport);
    await openSample(page);

    const tabs = page.getByRole('tablist', { name: 'Workbench panels' });
    await expect(tabs).toBeVisible();
    await expect(tabs.getByRole('tab', { name: 'Files' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Files' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Rules' })).toBeHidden();

    await tabs.getByRole('tab', { name: 'Files' }).press('ArrowRight');
    await expect(tabs.getByRole('tab', { name: 'Why' })).toBeFocused();
    await expect(tabs.getByRole('tab', { name: 'Why' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('region', { name: 'Why?' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Files' })).toBeHidden();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('theme and language choices survive a refresh', async ({ page }) => {
    await openSample(page);

    await page.getByRole('button', { name: 'Use light theme' }).click();
    await page.getByRole('combobox', { name: 'Choose language' }).selectOption('zh-CN');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.reload();
    await waitForAnalysis(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('combobox', { name: '选择语言' })).toHaveValue('zh-CN');
    await expect(page.getByRole('button', { name: '使用深色主题' })).toBeVisible();
  });

  test('paste mode normalizes Windows paths and keeps safe inputs', async ({ page }) => {
    await openSample(page);
    await page.getByRole('button', { name: 'Paste paths' }).click();
    const dialog = page.getByRole('dialog', { name: 'Paste rules and paths' });

    await dialog.getByLabel('.gitignore content').fill('*.tmp');
    await dialog.getByLabel('Project paths').fill('build\\cache.tmp\n../outside.tmp\nsrc/index.ts');
    await dialog.getByRole('button', { name: 'Analyze inputs' }).click();
    await waitForAnalysis(page);

    await expect(pathRow(page, 'build/cache.tmp')).toBeVisible();
    await expect(pathRow(page, 'outside.tmp')).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText('1 rejected or duplicate lines');

    await page.getByRole('button', { name: 'Paste paths' }).click();
    const reopened = page.getByRole('dialog', { name: 'Paste rules and paths' });
    await expect(reopened.getByLabel('Project paths')).toHaveValue(/\.\.\/outside\.tmp/u);
  });

  test('dialogs focus their first field, close with Escape, and restore focus', async ({
    page,
  }) => {
    await openSample(page);
    const opener = page.getByRole('button', { name: 'Paste paths' });
    await opener.focus();
    await opener.click();

    const dialog = page.getByRole('dialog', { name: 'Paste rules and paths' });
    await expect(dialog.getByLabel('.gitignore content')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test('does not upload data or emit console errors', async ({ page }) => {
    const externalRequests: string[] = [];
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('request', (request) => {
      const url = request.url();
      if (url.startsWith('blob:') || url.startsWith('data:')) return;
      if (new URL(url).origin !== 'http://127.0.0.1:4317') externalRequests.push(url);
    });
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await openSample(page);
    await selectPath(page, '.env.local');
    await page.getByRole('searchbox', { name: 'Search project paths' }).fill('env');

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
