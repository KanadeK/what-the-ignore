/// <reference types="node" />

import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

import { expect, test, type Page } from '@playwright/test';

import {
  desktopViewport,
  mobileViewport,
  openSample,
  setStoredPreferences,
  whyPanel,
} from './helpers';

const assetsDirectory = resolve(process.cwd(), 'docs/assets');

test.beforeAll(async () => {
  await mkdir(assetsDirectory, { recursive: true });
});

test.describe('release screenshots', () => {
  test.describe.configure({ mode: 'serial' });

  test('captures the dark desktop workbench', async ({ page }) => {
    await prepareDesktop(page, 'dark');
    await page.screenshot({
      path: resolve(assetsDirectory, 'screenshot-dark.png'),
      fullPage: false,
    });
  });

  test('captures the light desktop workbench', async ({ page }) => {
    await prepareDesktop(page, 'light');
    await page.screenshot({
      path: resolve(assetsDirectory, 'screenshot-light.png'),
      fullPage: false,
    });
  });

  test('captures the mobile explanation tab', async ({ page }) => {
    await page.setViewportSize(mobileViewport);
    await setStoredPreferences(page, { locale: 'en', theme: 'dark' });
    await openSample(page);
    await page.getByRole('tab', { name: 'Why' }).click();
    await expect(whyPanel(page)).toBeVisible();
    await page.screenshot({ path: resolve(assetsDirectory, 'mobile.png'), fullPage: false });
  });

  test('captures the real social preview route', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 640 });
    await setStoredPreferences(page, { locale: 'en', theme: 'dark' });
    await page.goto('/?social-preview');
    await expect(page.getByRole('heading', { name: 'WhatTheIgnore', level: 1 })).toBeVisible();
    await expect(page.getByText('Blocked negation', { exact: true })).toBeVisible();
    await page.screenshot({
      path: resolve(assetsDirectory, 'social-preview.png'),
      fullPage: false,
    });
  });
});

async function prepareDesktop(page: Page, theme: 'dark' | 'light'): Promise<void> {
  await page.setViewportSize(desktopViewport);
  await setStoredPreferences(page, { locale: 'en', theme });
  await openSample(page);
  await expect(whyPanel(page).locator('.path-title-block code')).toHaveText(
    'src/generated/keep.ts',
  );
  await expect(whyPanel(page)).toContainText('Blocked by parent');
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}
