import type { DatePrecision, Finish, Language } from '@/domain/types';

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * A release date at the precision the dataset records it: a day, a month or a
 * year. An unknown date returns null rather than a guessed one.
 */
export function releaseLabel(date: string | null, precision: DatePrecision): string | null {
  if (!date || precision === 'none') return null;
  const [year, month, day] = date.split('-');
  if (!year) return null;
  const monthName = month ? months[Number(month) - 1] : undefined;
  if (precision === 'day' && day && monthName) return `${Number(day)} ${monthName} ${year}`;
  if (precision === 'month' && monthName) return `${monthName} ${year}`;
  if (precision === 'year') return year;
  return null;
}

/** Labels are presentation only; the stored values stay as enum codes. */
export function languageLabel(language: Language): string {
  return language === 'en' ? 'English' : 'Chinese';
}

export function finishLabel(finish: Finish): string {
  return finish === 'foil' ? 'Foil' : 'Standard';
}
