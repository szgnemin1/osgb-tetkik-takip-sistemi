/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
export const HEALTH_DATA_RETENTION_BUSINESS_DAYS = 30;

export interface HealthDataRetentionInfo {
  uploadedAt: string;
  expiresAt: string;
  expiresAtDisplay: string;
  remainingBusinessDays: number;
  remainingCalendarDays: number;
  isExpired: boolean;
}

export function parseFlexibleDate(input?: string | number | Date | null): Date | null {
  if (input === undefined || input === null || input === '') return null;
  if (input instanceof Date) {
    return isNaN(input.getTime()) ? null : new Date(input.getTime());
  }
  if (typeof input === 'number') {
    const d = new Date(input);
    return isNaN(d.getTime()) ? null : d;
  }
  const str = String(input).trim();
  if (!str) return null;

  // Support Turkish dd.MM.yyyy [HH:mm...]
  const trMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (trMatch) {
    const day = parseInt(trMatch[1], 10);
    const month = parseInt(trMatch[2], 10) - 1;
    const year = parseInt(trMatch[3], 10);
    const d = new Date(year, month, day, 12, 0, 0, 0);
    if (!isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
      return d;
    }
  }

  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function addBusinessDays(start: Date, businessDays: number = HEALTH_DATA_RETENTION_BUSINESS_DAYS): Date {
  const result = new Date(start.getTime());
  let remaining = Math.max(0, Math.floor(businessDays));
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      remaining--;
    }
  }
  result.setHours(23, 59, 59, 999);
  return result;
}

export function countRemainingBusinessDays(fromDate: Date, expiresAt: Date): number {
  if (fromDate.getTime() >= expiresAt.getTime()) return 0;

  const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12, 0, 0, 0);
  const targetDay = new Date(expiresAt.getFullYear(), expiresAt.getMonth(), expiresAt.getDate(), 12, 0, 0, 0);

  let count = 0;
  while (cursor.getTime() < targetDay.getTime()) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      count++;
    }
  }
  return count;
}

export function getHealthDataRetentionInfo(
  referenceDateInput?: string | number | Date | null,
  now: Date = new Date()
): HealthDataRetentionInfo | null {
  const baseDate = parseFlexibleDate(referenceDateInput);
  if (!baseDate) return null;

  const expiresAt = addBusinessDays(baseDate, HEALTH_DATA_RETENTION_BUSINESS_DAYS);
  const remainingBusinessDays = countRemainingBusinessDays(now, expiresAt);
  const remainingCalendarDays = Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / 86400000));

  return {
    uploadedAt: baseDate.toISOString(),
    expiresAt: expiresAt.toISOString(),
    expiresAtDisplay: expiresAt.toLocaleDateString('tr-TR'),
    remainingBusinessDays,
    remainingCalendarDays,
    isExpired: now.getTime() > expiresAt.getTime(),
  };
}

export function isOlderThanRetentionWindow(dateStrOrIso?: string | null, now: Date = new Date()): boolean {
  const parsed = parseFlexibleDate(dateStrOrIso);
  if (!parsed) return false;
  const expiresAt = addBusinessDays(parsed, HEALTH_DATA_RETENTION_BUSINESS_DAYS);
  return expiresAt.getTime() < now.getTime();
}
