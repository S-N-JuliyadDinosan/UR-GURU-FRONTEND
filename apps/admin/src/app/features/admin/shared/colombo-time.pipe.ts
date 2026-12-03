import { Pipe, PipeTransform } from '@angular/core';

export function formatColomboDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${formatted} (Asia/Colombo)`;
}

/** Converts an HTML datetime-local string interpreted in Asia/Colombo (+05:30) to a UTC ISO string. */
export function colomboLocalToUtcIso(localDateTime: string): string {
  if (!localDateTime) return '';
  const normalized = localDateTime.length === 16 ? `${localDateTime}:00` : localDateTime;
  const parsed = new Date(`${normalized}+05:30`);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
}

@Pipe({
  name: 'colomboTime',
  standalone: true,
})
export class ColomboTimePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    return formatColomboDateTime(value);
  }
}
