/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import path from 'path';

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
