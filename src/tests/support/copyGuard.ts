import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Claims that only hold until the next release: a set that is the biggest,
 * earliest or only one of its kind stops being any of those as soon as another
 * set ships. The guard looks for one of these words next to a set-ish noun, so
 * "the only cards you own" stays out of scope while "the only series with a
 * BASE tier" does not.
 */
const CLAIMS =
  /(?<!-)\b(largest|smallest|biggest|first|latest|newest|most recent|fewest|so far|the only|only set|only series)\b/i;

/** What a claim would be made about: sets, the line they belong to, the catalog. */
const SUBJECTS = /\b(sets?|series|editions?|catalogs?|catalogues?)\b/i;

/** A line carrying this marker is exempt: it quotes the rule rather than making a claim. */
export const COPY_GUARD_ALLOW = 'copy-guard-allow';

export interface CopyOffender {
  file: string;
  line: number;
  text: string;
}

/** True when a piece of prose claims a set is the biggest, earliest, only, … */
export function isSuperlativeClaim(text: string): boolean {
  return CLAIMS.test(text) && SUBJECTS.test(text);
}

/**
 * JSX text nodes, line by line: everything between a tag's `>` and the next tag
 * or `{…}`, so prose that wraps onto a second line stays whole. Matching the
 * run directly, rather than stripping the file, keeps a stray `<` or `{`
 * elsewhere in the file from swallowing the copy.
 */
function jsxTextByLine(contents: string): Map<number, string[]> {
  const byLine = new Map<number, string[]>();
  const run = />([^<>{}]+)(?=<|\{)/g;
  let match: RegExpExecArray | null;
  while ((match = run.exec(contents)) !== null) {
    let line = contents.slice(0, match.index).split('\n').length;
    for (const piece of (match[1] ?? '').split('\n')) {
      const text = piece.trim();
      if (text) {
        byLine.set(line, [...(byLine.get(line) ?? []), text]);
      }
      line += 1;
    }
  }
  return byLine;
}

/** Prose candidates per line: quoted strings and the JSX text a reader sees. */
function proseByLine(contents: string): string[][] {
  const jsxText = jsxTextByLine(contents);
  return contents.split('\n').map((line, index) => {
    const trimmed = line.trimStart();
    const code = trimmed.startsWith('//') || trimmed.startsWith('*');
    const literals = code
      ? []
      : [
          ...(line.match(/(['"])(?:\\.|(?!\1).)*\1/g) ?? []),
          ...(line.match(/`(?:\\.|[^`\\])*`/g) ?? []),
        ].map((raw) => raw.replace(/^[`'"]|[`'"]$/g, '').trim());

    return [...(jsxText.get(index + 1) ?? []), ...literals].filter(
      (text) => text.length >= 12 && /\s/.test(text) && /[a-z]/.test(text),
    );
  });
}

/**
 * Reads one file's prose and returns the lines that make a rotting claim.
 * Source code is checked through its strings and text nodes alone, so
 * identifiers and operators cannot trip it; Markdown is checked line by line,
 * since all of it is prose.
 */
export function scanText(
  file: string,
  contents: string,
  { rawLines }: { rawLines: boolean } = { rawLines: false },
): CopyOffender[] {
  const lines = contents.split('\n');
  const prose = proseByLine(contents);

  const offenders: CopyOffender[] = [];
  lines.forEach((line, index) => {
    if (line.includes(COPY_GUARD_ALLOW)) return;
    // JSX prose wraps onto a second line, so an unfinished sentence is read with
    // the line after it: a claim split in two is still one claim. A sentence
    // that already ended is not joined to the next one, so neighbours cannot
    // lend each other a word.
    const own = prose[index] ?? [];
    const next = prose[index + 1] ?? [];
    const finished = /[.!?:]$/.test(own.join(' ').trim());
    const carried = own.length === 0 || finished ? own.join(' ') : [...own, ...next].join(' ');
    const matchesOwn = [...(rawLines ? [line] : []), ...own].some(isSuperlativeClaim);
    // A claim that starts here is reported here, unless the next line carries
    // the claim by itself: then that line is the one to point at.
    const matchesAcross = !matchesOwn && !next.some(isSuperlativeClaim) && isSuperlativeClaim(carried);
    if (matchesOwn || matchesAcross) {
      offenders.push({ file, line: index + 1, text: line.trim() });
    }
  });
  return offenders;
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(absolute);
    return /\.(ts|tsx)$/.test(entry.name) ? [absolute] : [];
  });
}

/**
 * Every user-facing string in the app: the routes, the components they render
 * and the copy the domain builds (provenance, labels, toasts).
 */
export function appFiles(root: string, directories: string[]): string[] {
  return directories.flatMap((directory) => sourceFiles(path.join(root, directory)));
}

export function scanAppCopy(root: string, directories: string[]): CopyOffender[] {
  return appFiles(root, directories).flatMap((absolute) =>
    scanText(path.relative(root, absolute).split(path.sep).join('/'), readFileSync(absolute, 'utf8')),
  );
}

/** The README, where fenced code blocks are skipped because they are not prose. */
export function scanReadme(root: string): CopyOffender[] {
  const contents = readFileSync(path.join(root, 'README.md'), 'utf8');
  let fenced = false;
  const prose: string[] = [];
  for (const line of contents.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      fenced = !fenced;
      prose.push('');
      continue;
    }
    prose.push(fenced ? '' : line);
  }
  return scanText('README.md', prose.join('\n'), { rawLines: true });
}
