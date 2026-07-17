import type { GitignoreSourceInput } from '../../src/types';

export interface MatcherCase {
  readonly name: string;
  readonly sources?: readonly GitignoreSourceInput[];
  readonly gitignore?: string;
  readonly path: string;
  readonly ignored: boolean;
  /** Some host filesystems cannot create this path faithfully. */
  readonly compatibility?: boolean;
}

export const matcherCases: readonly MatcherCase[] = [
  { name: 'literal root file', gitignore: 'debug.log', path: 'debug.log', ignored: true },
  { name: 'literal mismatch', gitignore: 'debug.log', path: 'release.log', ignored: false },
  {
    name: 'slashless literal at depth',
    gitignore: 'debug.log',
    path: 'logs/debug.log',
    ignored: true,
  },
  { name: 'root anchored file', gitignore: '/debug.log', path: 'debug.log', ignored: true },
  {
    name: 'root anchor excludes nested file',
    gitignore: '/debug.log',
    path: 'logs/debug.log',
    ignored: false,
  },
  { name: 'single star suffix', gitignore: '*.log', path: 'debug.log', ignored: true },
  { name: 'single star suffix at depth', gitignore: '*.log', path: 'var/debug.log', ignored: true },
  { name: 'single star suffix mismatch', gitignore: '*.log', path: 'debug.txt', ignored: false },
  { name: 'question mark one character', gitignore: 'file?.txt', path: 'file1.txt', ignored: true },
  {
    name: 'question mark is exactly one',
    gitignore: 'file?.txt',
    path: 'file12.txt',
    ignored: false,
  },
  { name: 'numeric range', gitignore: 'file[0-9].txt', path: 'file7.txt', ignored: true },
  { name: 'numeric range mismatch', gitignore: 'file[0-9].txt', path: 'filex.txt', ignored: false },
  { name: 'alphabetic range', gitignore: 'file[a-c].txt', path: 'fileb.txt', ignored: true },
  {
    name: 'negated character range',
    gitignore: 'file[!0-9].txt',
    path: 'filex.txt',
    ignored: true,
  },
  {
    name: 'negated character range mismatch',
    gitignore: 'file[!0-9].txt',
    path: 'file2.txt',
    ignored: false,
  },
  { name: 'double star leading', gitignore: '**/debug.log', path: 'a/b/debug.log', ignored: true },
  {
    name: 'double star leading zero directories',
    gitignore: '**/debug.log',
    path: 'debug.log',
    ignored: true,
  },
  {
    name: 'double star middle',
    gitignore: 'a/**/debug.log',
    path: 'a/b/c/debug.log',
    ignored: true,
  },
  {
    name: 'double star middle zero directories',
    gitignore: 'a/**/debug.log',
    path: 'a/debug.log',
    ignored: true,
  },
  {
    name: 'double star trailing contents',
    gitignore: 'build/**',
    path: 'build/assets/app.js',
    ignored: true,
  },
  {
    name: 'double star trailing does not target directory itself',
    gitignore: 'build/**',
    path: 'build/',
    ignored: false,
  },
  { name: 'globstar extension', gitignore: '**/*.log', path: 'deep/path/debug.log', ignored: true },
  { name: 'globstar extension at root', gitignore: '**/*.log', path: 'debug.log', ignored: true },
  {
    name: 'globstar extension mismatch',
    gitignore: '**/*.log',
    path: 'deep/path/debug.txt',
    ignored: false,
  },
  {
    name: 'slash pattern exact depth',
    gitignore: 'docs/*.md',
    path: 'docs/readme.md',
    ignored: true,
  },
  {
    name: 'slash pattern does not cross separator',
    gitignore: 'docs/*.md',
    path: 'docs/api/readme.md',
    ignored: false,
  },
  {
    name: 'slash pattern anchored to source directory',
    gitignore: 'docs/*.md',
    path: 'x/docs/readme.md',
    ignored: false,
  },
  { name: 'directory rule root', gitignore: 'cache/', path: 'cache/item.bin', ignored: true },
  {
    name: 'directory rule at depth',
    gitignore: 'cache/',
    path: 'var/cache/item.bin',
    ignored: true,
  },
  {
    name: 'directory rule prefix mismatch',
    gitignore: 'cache/',
    path: 'cacheable/item.bin',
    ignored: false,
  },
  { name: 'anchored directory root', gitignore: '/cache/', path: 'cache/item.bin', ignored: true },
  {
    name: 'anchored directory excludes nested directory',
    gitignore: '/cache/',
    path: 'var/cache/item.bin',
    ignored: false,
  },
  {
    name: 'directory-only does not match same-named file',
    gitignore: 'cache/',
    path: 'cache',
    ignored: false,
  },
  { name: 'non-directory literal matches file', gitignore: 'cache', path: 'cache', ignored: true },
  {
    name: 'non-directory literal matches directory descendants',
    gitignore: 'cache',
    path: 'cache/item.bin',
    ignored: true,
  },
  { name: 'escaped hash is a pattern', gitignore: '\\#draft', path: '#draft', ignored: true },
  { name: 'hash begins a comment', gitignore: '#draft', path: '#draft', ignored: false },
  {
    name: 'space before hash is not a comment',
    gitignore: ' #draft',
    path: ' #draft',
    ignored: true,
  },
  {
    name: 'escaped exclamation is literal',
    gitignore: '\\!important',
    path: '!important',
    ignored: true,
  },
  { name: 'blank line does not match', gitignore: '', path: 'anything.txt', ignored: false },
  {
    name: 'comment after pattern has no effect',
    gitignore: '*.log\n# keep logs out',
    path: 'debug.log',
    ignored: true,
  },
  {
    name: 'unescaped trailing spaces are discarded',
    gitignore: 'filename   ',
    path: 'filename',
    ignored: true,
  },
  {
    name: 'escaped trailing space is significant',
    gitignore: 'filename\\ ',
    path: 'filename ',
    ignored: true,
    compatibility: false,
  },
  { name: 'space inside a filename', gitignore: 'my file.txt', path: 'my file.txt', ignored: true },
  { name: 'unicode filename', gitignore: '临时-*.txt', path: '临时-数据.txt', ignored: true },
  { name: 'unicode mismatch', gitignore: '临时-*.txt', path: '永久-数据.txt', ignored: false },
  { name: 'case-sensitive mismatch', gitignore: 'README.md', path: 'readme.md', ignored: false },
  { name: 'dotfile wildcard', gitignore: '.*.swp', path: '.notes.swp', ignored: true },
  {
    name: 'wildcard within component',
    gitignore: 'foo*bar',
    path: 'foo-middle-bar',
    ignored: true,
  },
  {
    name: 'wildcard component mismatch',
    gitignore: 'foo*bar',
    path: 'foo-middle-baz',
    ignored: false,
  },
  {
    name: 'last positive wins',
    gitignore: '*.log\n!important.log\nimportant.log',
    path: 'important.log',
    ignored: true,
  },
  {
    name: 'last negation wins',
    gitignore: '*.log\n!important.log',
    path: 'important.log',
    ignored: false,
  },
  {
    name: 'negation does not affect other match',
    gitignore: '*.log\n!important.log',
    path: 'debug.log',
    ignored: true,
  },
  {
    name: 'env example re-included',
    gitignore: '.env*\n!.env.example',
    path: '.env.example',
    ignored: false,
  },
  {
    name: 'other env file stays ignored',
    gitignore: '.env*\n!.env.example',
    path: '.env.local',
    ignored: true,
  },
  {
    name: 'negation blocked by ignored parent',
    gitignore: 'build/\n!build/keep.txt',
    path: 'build/keep.txt',
    ignored: true,
  },
  {
    name: 'parent then file are re-included',
    gitignore: 'build/\n!build/\n!build/keep.txt',
    path: 'build/keep.txt',
    ignored: false,
  },
  {
    name: 'broad rule blocks nested negation',
    gitignore: '*\n!keep.txt',
    path: 'sub/keep.txt',
    ignored: true,
  },
  {
    name: 'broad rule allows root negation',
    gitignore: '*\n!keep.txt',
    path: 'keep.txt',
    ignored: false,
  },
  {
    name: 'directories re-included before basename',
    gitignore: '*\n!*/\n!keep.txt',
    path: 'sub/keep.txt',
    ignored: false,
  },
  { name: 'one-level slash star', gitignore: 'sub/*.tmp', path: 'sub/file.tmp', ignored: true },
  {
    name: 'one-level slash star deep mismatch',
    gitignore: 'sub/*.tmp',
    path: 'sub/deep/file.tmp',
    ignored: false,
  },
  {
    name: 'slash globstar direct child',
    gitignore: 'sub/**/*.tmp',
    path: 'sub/file.tmp',
    ignored: true,
  },
  {
    name: 'slash globstar deep child',
    gitignore: 'sub/**/*.tmp',
    path: 'sub/deep/file.tmp',
    ignored: true,
  },
  { name: 'root slash wildcard', gitignore: '/*.tmp', path: 'file.tmp', ignored: true },
  {
    name: 'root slash wildcard excludes deep file',
    gitignore: '/*.tmp',
    path: 'sub/file.tmp',
    ignored: false,
  },
  { name: 'question mark does not cross slash', gitignore: 'a?b', path: 'a/b', ignored: false },
  { name: 'multiple stars in component', gitignore: 'a**b', path: 'axyzb', ignored: true },
  {
    name: 'nested source applies relative pattern',
    sources: [{ path: 'sub/.gitignore', content: '*.tmp' }],
    path: 'sub/file.tmp',
    ignored: true,
  },
  {
    name: 'nested source does not affect sibling',
    sources: [{ path: 'sub/.gitignore', content: '*.tmp' }],
    path: 'other/file.tmp',
    ignored: false,
  },
  {
    name: 'nested anchored pattern applies at its root',
    sources: [{ path: 'sub/.gitignore', content: '/file.tmp' }],
    path: 'sub/file.tmp',
    ignored: true,
  },
  {
    name: 'nested anchored pattern excludes deeper path',
    sources: [{ path: 'sub/.gitignore', content: '/file.tmp' }],
    path: 'sub/deep/file.tmp',
    ignored: false,
  },
  {
    name: 'nested negation overrides root wildcard',
    sources: [
      { path: '.gitignore', content: '*.log' },
      { path: 'sub/.gitignore', content: '!keep.log' },
    ],
    path: 'sub/keep.log',
    ignored: false,
  },
  {
    name: 'nested positive overrides root negation',
    sources: [
      { path: '.gitignore', content: '*.txt\n!sub/keep.txt' },
      { path: 'sub/.gitignore', content: 'keep.txt' },
    ],
    path: 'sub/keep.txt',
    ignored: true,
  },
  {
    name: 'ignore file inside excluded directory is not read',
    sources: [
      { path: '.gitignore', content: 'sub/' },
      { path: 'sub/.gitignore', content: '!keep.txt' },
    ],
    path: 'sub/keep.txt',
    ignored: true,
  },
  {
    name: 'nested ignore can restore child when directory is visible',
    sources: [
      { path: '.gitignore', content: 'sub/*\n!sub/' },
      { path: 'sub/.gitignore', content: '!keep.txt' },
    ],
    path: 'sub/keep.txt',
    ignored: false,
  },
  {
    name: 'deep nested source is relative to itself',
    sources: [{ path: 'packages/app/.gitignore', content: '/dist/' }],
    path: 'packages/app/dist/index.js',
    ignored: true,
  },
  {
    name: 'deep nested source anchor excludes deeper same name',
    sources: [{ path: 'packages/app/.gitignore', content: '/dist/' }],
    path: 'packages/app/src/dist/index.js',
    ignored: false,
  },
  {
    name: 'three source levels use deepest decision',
    sources: [
      { path: '.gitignore', content: '*.json' },
      { path: 'packages/.gitignore', content: '!*.json' },
      { path: 'packages/app/.gitignore', content: 'private.json' },
    ],
    path: 'packages/app/private.json',
    ignored: true,
  },
  {
    name: 'three source levels can end tracked',
    sources: [
      { path: '.gitignore', content: '*.json' },
      { path: 'packages/.gitignore', content: '!*.json' },
      { path: 'packages/app/.gitignore', content: '!public.json' },
    ],
    path: 'packages/app/public.json',
    ignored: false,
  },
];

export function sourcesForCase(testCase: MatcherCase): readonly GitignoreSourceInput[] {
  return testCase.sources ?? [{ path: '.gitignore', content: testCase.gitignore ?? '' }];
}
