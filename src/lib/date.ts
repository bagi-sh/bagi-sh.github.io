/**
 * Centralized date formatting utilities.
 * All numeric dates enforce DD/MM/YYYY regardless of page locale.
 */

const DEFAULT_TIMEZONE = 'America/Bahia';

/**
 * Formats a Date, Unix timestamp (ms), or ISO string as DD/MM/YYYY.
 */
export function formatNumericDate(
  input: Date | number | string,
  timeZone = DEFAULT_TIMEZONE,
): string {
  const date = input instanceof Date ? input : new Date(input);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone,
  }).format(date);
}
