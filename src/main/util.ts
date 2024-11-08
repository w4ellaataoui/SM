/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import path from 'path';
import { Dayjs } from 'dayjs';

export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 1212;
    const url = new URL(`http://localhost:${port}`);
    url.pathname = htmlFileName;
    return url.href;
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`;
}

// Custom RTL sorting function
export function customRTLCompareExams(a: any, b: any) {
  const reversedA = a.Class.name.split('').reverse().join('');
  const reversedB = b.Class.name.split('').reverse().join('');
  if (reversedA < reversedB) return -1;
  if (reversedA > reversedB) return 1;
  return 0;
}

// export const isBeforeOrEqual = (date1: Dayjs, date2: Dayjs) =>
//   date1.isBefore(date2, 'minute') || date1.isSame(date2, 'minute');
// export const isAfterOrEqual = (date1: Dayjs, date2: Dayjs) =>
//   date1.isAfter(date2, 'minute') || date1.isSame(date2, 'minute');
// export function xor(a: boolean, b: boolean) {
//   return a ? !b : b;
// }
