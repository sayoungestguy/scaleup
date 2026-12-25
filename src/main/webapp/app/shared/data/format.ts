import dayjs from 'dayjs';

/** The viewer's own time zone, as people write it: "GMT+8" or "BST". */
const zoneOf = (date: dayjs.Dayjs) =>
  new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(date.toDate()).find(part => part.type === 'timeZoneName')
    ?.value ?? '';

export const formatDay = (date: dayjs.Dayjs) => date.format('ddd D MMM YYYY');

export const formatTime = (date: dayjs.Dayjs) => `${date.format('HH:mm')} ${zoneOf(date)}`.trim();

export const formatDateTime = (date: dayjs.Dayjs) => `${formatDay(date)}, ${formatTime(date)}`;

export const formatHours = (hours: number) => (hours === 1 ? '1 hour' : `${hours} hours`);

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
