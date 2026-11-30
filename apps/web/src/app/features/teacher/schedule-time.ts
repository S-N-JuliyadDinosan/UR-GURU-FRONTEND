import { validLocalDate } from './teacher-account.model';
/** Wall-clock conversion only; no backend timestamp format is asserted. */
export function scheduleInstant(
  date: string,
  time: string,
  timezone: string | null,
): number | null {
  if (!validLocalDate(date, time) || !timezone) return null;
  try {
    const target = Date.parse(date + 'T' + time + ':00Z');
    const format = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    let result = target;
    for (let i = 0; i < 4; i++) {
      const parts = format.formatToParts(result);
      const part = (type: string) => parts.find((p) => p.type === type)!.value;
      const wall = Date.parse(
        part('year') +
          '-' +
          part('month') +
          '-' +
          part('day') +
          'T' +
          part('hour') +
          ':' +
          part('minute') +
          ':00Z',
      );
      if (wall === target) return result;
      result += target - wall;
    }
    return null;
  } catch {
    return null;
  }
}
export function sameDayDuration(time: string, duration: number | null): boolean {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  if (duration === null) return true;
  const [h, m] = time.split(':').map(Number);
  return Number.isFinite(duration) && duration > 0 && h * 60 + m + duration <= 1440;
}
export function endTime(time: string, duration: number | null): string | null {
  if (duration === null || !sameDayDuration(time, duration)) return null;
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + duration;
  if (!Number.isInteger(duration))
    return new Date(total * 60000)
      .toISOString()
      .slice(11, 23)
      .replace(/\.000$/, '');
  return (
    String(Math.floor(total / 60)).padStart(2, '0') +
    ':' +
    String(Math.floor(total % 60)).padStart(2, '0')
  );
}
export function overlaps(
  a: { date: string; time: string; timezone: string | null; duration: number | null },
  b: { date: string; time: string; timezone: string | null; duration: number | null },
): boolean | null {
  const startA = scheduleInstant(a.date, a.time, a.timezone),
    startB = scheduleInstant(b.date, b.time, b.timezone);
  if (startA === null || startB === null || a.duration === null || b.duration === null) return null;
  return startA < startB + b.duration * 60000 && startB < startA + a.duration * 60000;
}
