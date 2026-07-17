import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StatusBadge } from '../../src/components/StatusBadge';
import { WhyPanel } from '../../src/components/WhyPanel';
import { analyzeProject } from '../../src/core';
import {
  english,
  readStoredLocale,
  resolveLocale,
  resources,
  setLocale,
  simplifiedChinese,
  storeLocale,
  translate,
  useI18n,
} from '../../src/i18n';
import { sampleProject } from '../../src/samples';

describe('internationalization', () => {
  it('keeps exact key parity between English and Simplified Chinese', () => {
    expect(Object.keys(simplifiedChinese).sort()).toEqual(Object.keys(english).sort());
    expect(Object.keys(resources)).toEqual(['en', 'zh-CN']);
  });

  it('interpolates parameters and falls back to English or the dotted key', () => {
    expect(translate('zh-CN', 'rules.matches', { count: 3 })).toBe('匹配 3 项');
    expect(translate('en', 'missing.dotted.key')).toBe('missing.dotted.key');
  });

  it('uses a stored choice before browser-language detection', () => {
    expect(resolveLocale('en', ['zh-CN'])).toBe('en');
    expect(resolveLocale(null, ['zh-Hans-CN'])).toBe('zh-CN');
    expect(resolveLocale(null, ['fr-FR', 'en-US'])).toBe('en');
  });

  it('handles unavailable localStorage without throwing', () => {
    const throwingStorage = {
      getItem(): string | null {
        throw new Error('blocked');
      },
    } as unknown as Storage;

    expect(readStoredLocale(throwingStorage)).toBeNull();
  });

  it('reports when a locale preference cannot be persisted', () => {
    const throwingStorage = {
      setItem(): void {
        throw new Error('blocked');
      },
    } as unknown as Storage;

    expect(storeLocale('zh-CN', throwingStorage)).toBe(false);
    expect(storeLocale('zh-CN', null)).toBe(false);
  });

  it('exposes a shared useI18n locale, setter, and translator', () => {
    setLocale('en');
    const { result } = renderHook(() => useI18n());

    act(() => {
      result.current.setLocale('zh-CN');
    });

    expect(result.current.locale).toBe('zh-CN');
    expect(result.current.t('app.tagline')).toBe('看清 Git 为什么忽略这个文件。');
  });

  it('localizes statuses, path explanations, match traces, and warning reasons', () => {
    setLocale('zh-CN');
    const report = analyzeProject({
      sources: sampleProject.sources,
      paths: sampleProject.paths,
      now: '2026-07-15T00:00:00.000Z',
    });
    const analysis = report.paths.find((path) => path.path === sampleProject.selectedPath);
    if (analysis === undefined) {
      throw new Error('The teaching sample path is missing.');
    }

    render(
      <>
        <StatusBadge status="Blocked negation" />
        <WhyPanel
          report={report}
          selectedPath={sampleProject.selectedPath}
          onApplySuggestion={vi.fn()}
          onCopyCommand={vi.fn()}
        />
      </>,
    );

    expect(screen.getByText('否定规则受阻')).toBeInTheDocument();
    expect(screen.queryByText(analysis.explanation)).not.toBeInTheDocument();
    for (const match of analysis.matchedRules) {
      expect(screen.queryByText(match.explanation)).not.toBeInTheDocument();
    }
    for (const warning of analysis.warnings) {
      expect(screen.queryByText(warning.message)).not.toBeInTheDocument();
      expect(screen.queryByText(warning.reason)).not.toBeInTheDocument();
    }
    expect(screen.getAllByText(/父目录/u).length).toBeGreaterThan(0);
  });
});
