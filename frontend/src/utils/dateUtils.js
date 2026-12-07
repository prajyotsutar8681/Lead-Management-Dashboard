const INACTIVE_STATUSES = new Set(['Converted', 'Lost']);

/**
 * Return today's date normalized to local calendar midnight (00:00:00.000).
 */
export function getStartOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Parse a date string/Date and normalize it to local calendar midnight.
 * Handles YYYY-MM-DD strings without UTC-offset day shifting.
 */
export function normalizeToLocalMidnight(dateInput) {
  if (!dateInput) return null;

  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [year, month, day] = dateInput.trim().split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/**
 * Return true if the lead's follow-up date matches today's local calendar date
 * and the lead is not Converted or Lost.
 */
export function isDueToday(dateStr, status) {
  if (INACTIVE_STATUSES.has(status)) return false;
  const followUpDate = normalizeToLocalMidnight(dateStr);
  if (!followUpDate) return false;

  return followUpDate.getTime() === getStartOfToday().getTime();
}

/**
 * Return true if the lead's follow-up date is strictly before today's local
 * calendar date and the lead is not Converted or Lost.
 */
export function isOverdue(dateStr, status) {
  if (INACTIVE_STATUSES.has(status)) return false;
  const followUpDate = normalizeToLocalMidnight(dateStr);
  if (!followUpDate) return false;

  return followUpDate.getTime() < getStartOfToday().getTime();
}

/**
 * Return the whole number of calendar days a follow-up is overdue.
 */
export function getDaysOverdue(dateStr) {
  const followUpDate = normalizeToLocalMidnight(dateStr);
  if (!followUpDate) return 0;

  const diffMs = getStartOfToday().getTime() - followUpDate.getTime();
  return Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Format a follow-up date for display in local calendar format.
 */
export function formatFollowUpDate(dateStr) {
  const followUpDate = normalizeToLocalMidnight(dateStr);
  if (!followUpDate) return 'No date';

  return followUpDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format a date string/Date as YYYY-MM-DD in local calendar time for <input type="date" />.
 */
export function toDateInputValue(dateStr) {
  const normalized = normalizeToLocalMidnight(dateStr);
  if (!normalized) return '';

  const year = normalized.getFullYear();
  const month = String(normalized.getMonth() + 1).padStart(2, '0');
  const day = String(normalized.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
