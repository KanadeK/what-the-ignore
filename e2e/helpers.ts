import { expect, type Locator, type Page } from '@playwright/test';

export const desktopViewport = { width: 1440, height: 900 } as const;
export const mobileViewport = { width: 390, height: 844 } as const;

export async function openSample(page: Page): Promise<void> {
  await page.goto('/');
  await waitForAnalysis(page);
  await expect(page.getByRole('link', { name: 'WhatTheIgnore home' })).toBeVisible();
}

export async function waitForAnalysis(page: Page): Promise<void> {
  await expect(page.locator('.analysis-state .status-complete')).toHaveCount(1);
}

export function pathRow(page: Page, path: string): Locator {
  return page
    .locator('button.file-row')
    .filter({ has: page.locator(`code[title=${JSON.stringify(path)}]`) });
}

export function whyPanel(page: Page): Locator {
  return page.getByRole('region', { name: 'Why?' });
}

export async function selectPath(page: Page, path: string): Promise<void> {
  const row = pathRow(page, path);
  await expect(row).toHaveCount(1);
  await row.click();
  await expect(whyPanel(page).locator('.path-title-block code')).toHaveText(path);
}

export async function setStoredPreferences(
  page: Page,
  options: { readonly locale?: 'en' | 'zh-CN'; readonly theme?: 'dark' | 'light' },
): Promise<void> {
  await page.addInitScript((preferences) => {
    if (preferences.locale !== undefined) {
      window.localStorage.setItem('what-the-ignore:locale', preferences.locale);
    }
    if (preferences.theme !== undefined) {
      window.localStorage.setItem('what-the-ignore:theme', preferences.theme);
    }
  }, options);
}
