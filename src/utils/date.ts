export function normalizeDate(value: string): string | null {
  const match = /^(\d{4,})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  let yearText = match[1];
  if (yearText.length > 4) {
    if (yearText.length !== 5 || !yearText.startsWith('20') || yearText[2] !== '0') return null;
    yearText = `${yearText.slice(0, 2)}${yearText.slice(3)}`;
  }

  const year = Number(yearText);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (!daysInMonth || day < 1 || day > daysInMonth) return null;

  return `${yearText}-${match[2]}-${match[3]}`;
}

export function correctDateInput(value: string): string {
  const match = /^(\d{5})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match || !match[1].startsWith('20') || match[1][2] !== '0') return value;
  return `${match[1].slice(0, 2)}${match[1].slice(3)}-${match[2]}-${match[3]}`;
}
