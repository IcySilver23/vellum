import path from 'node:path';

import { appFiles, isSuperlativeClaim, scanAppCopy, scanReadme, scanText } from './support/copyGuard';

const ROOT = process.cwd();
const APP_DIRECTORIES = ['src/app', 'src/components', 'src/domain', 'src/features'];

/** Readable failure output: the offending line, not a bare "expected [] to equal []". */
function describeOffenders(offenders: { file: string; line: number; text: string }[]): string[] {
  return offenders.map((offender) => `${offender.file}:${offender.line}  ${offender.text}`);
}

describe('copy guard', () => {
  it('recognises a claim about a set and ignores copy that makes none', () => {
    expect(isSuperlativeClaim('The largest Moon Edition series so far.')).toBe(true);
    expect(isSuperlativeClaim('The first set with a BASE tier.')).toBe(true);
    expect(isSuperlativeClaim('Preview only')).toBe(false);
    expect(isSuperlativeClaim('Search the active catalog for a code.')).toBe(false);
    expect(isSuperlativeClaim('Fresh-eyes review removed the screens that only restated the others.')).toBe(false);
  });

  it('reads a JSX sentence that wraps, and names the line the claim starts on', () => {
    const copy = [
      '<View>',
      '  <Text>',
      '    Moon 4 was the first to carry',
      '    a Zenith series.',
      '  </Text>',
      '</View>',
    ].join('\n');

    expect(scanText('wrapped.tsx', copy).map((offender) => offender.line)).toEqual([3]);
  });

  it('lets a line quote the rule when it carries the marker', () => {
    const copy = 'They avoid claims that a set is the largest. <!-- copy-guard-allow -->';
    expect(scanText('rule.md', copy, { rawLines: true })).toEqual([]);
  });

  it('finds no superlative claim about sets in the app copy', () => {
    expect(describeOffenders(scanAppCopy(ROOT, APP_DIRECTORIES))).toEqual([]);
  });

  it('finds none in the README', () => {
    expect(describeOffenders(scanReadme(ROOT))).toEqual([]);
  });

  it('scans the app it claims to scan', () => {
    // A guard that walked no files would pass forever.
    const files = appFiles(ROOT, APP_DIRECTORIES);
    expect(files.length).toBeGreaterThan(40);
    expect(files.some((file) => file.endsWith(`set${path.sep}[id].tsx`))).toBe(true);
  });
});
