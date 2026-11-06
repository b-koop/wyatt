const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const SECTION_2_BUSINESS_DAYS = 3;

export function calculateSection2Deadline(firstWorkDate: string, expectedLastWorkDate: string): string {
  if (!isValidDateOnly(firstWorkDate) || !isValidDateOnly(expectedLastWorkDate) || expectedLastWorkDate < firstWorkDate) {
    throw new RangeError('Form I-9 work dates must be valid, ordered calendar dates');
  }

  const holidays = usFederalHolidays(Number(firstWorkDate.slice(0, 4)));
  if (countUsBusinessDays(firstWorkDate, expectedLastWorkDate, holidays) < SECTION_2_BUSINESS_DAYS) return firstWorkDate;

  let deadline = firstWorkDate;
  let businessDaysAfterHire = 0;
  while (businessDaysAfterHire < SECTION_2_BUSINESS_DAYS) {
    deadline = addCalendarDays(deadline, 1);
    if (isUsBusinessDay(deadline, holidays)) businessDaysAfterHire += 1;
  }
  return deadline;
}

function countUsBusinessDays(startDate: string, endDate: string, holidays: ReadonlySet<string>): number {
  let count = 0;
  for (let date = startDate; date <= endDate && count < SECTION_2_BUSINESS_DAYS; date = addCalendarDays(date, 1)) {
    if (isUsBusinessDay(date, holidays)) count += 1;
  }
  return count;
}

function isUsBusinessDay(date: string, holidays: ReadonlySet<string>): boolean {
  const dayOfWeek = toUtcDate(date).getUTCDay();
  return dayOfWeek !== 0 && dayOfWeek !== 6 && !holidays.has(date);
}

function usFederalHolidays(year: number): ReadonlySet<string> {
  const holidays = new Set<string>();
  for (const holidayYear of [year - 1, year, year + 1]) {
    addObservedHoliday(holidays, `${holidayYear}-01-01`);
    addObservedHoliday(holidays, `${holidayYear}-07-04`);
    addObservedHoliday(holidays, `${holidayYear}-11-11`);
    addObservedHoliday(holidays, `${holidayYear}-12-25`);
    if (holidayYear >= 2021) addObservedHoliday(holidays, `${holidayYear}-06-19`);
    holidays.add(nthWeekdayOfMonth(holidayYear, 1, 1, 3));
    holidays.add(nthWeekdayOfMonth(holidayYear, 2, 1, 3));
    holidays.add(lastWeekdayOfMonth(holidayYear, 5, 1));
    holidays.add(nthWeekdayOfMonth(holidayYear, 9, 1, 1));
    holidays.add(nthWeekdayOfMonth(holidayYear, 10, 1, 2));
    holidays.add(nthWeekdayOfMonth(holidayYear, 11, 4, 4));
  }
  return holidays;
}

function addObservedHoliday(holidays: Set<string>, holiday: string): void {
  const dayOfWeek = toUtcDate(holiday).getUTCDay();
  holidays.add(dayOfWeek === 6 ? addCalendarDays(holiday, -1) : dayOfWeek === 0 ? addCalendarDays(holiday, 1) : holiday);
}


function nthWeekdayOfMonth(year: number, month: number, weekday: number, occurrence: number): string {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return formatUtcDate(new Date(Date.UTC(year, month - 1, 1 + offset + 7 * (occurrence - 1))));
}

function lastWeekdayOfMonth(year: number, month: number, weekday: number): string {
  const last = new Date(Date.UTC(year, month, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return formatUtcDate(new Date(Date.UTC(year, month - 1, last.getUTCDate() - offset)));
}

export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY.test(value)) return false;
  const date = toUtcDate(value);
  return formatUtcDate(date) === value;
}

function addCalendarDays(date: string, amount: number): string {
  const result = toUtcDate(date);
  result.setUTCDate(result.getUTCDate() + amount);
  return formatUtcDate(result);
}

function toUtcDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
