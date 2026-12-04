/** `3 printings`, `1 printing` — used wherever a count is shown to the collector. */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
