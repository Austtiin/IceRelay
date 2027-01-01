const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "12-08" becomes "December 8". */
export function formatMonthDay(monthDay: string) {
  const [month, day] = monthDay.split('-').map(Number);
  return `${months[month - 1]} ${day}`;
}

/** "2024-03-16" becomes "March 16, 2024", without time zone shifts. */
export function formatIsoDate(date: string) {
  return `${formatMonthDay(date.slice(5))}, ${date.slice(0, 4)}`;
}
