/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import path from 'path';
import { Dayjs } from 'dayjs';
import { exec } from 'child_process';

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

export function setEnvVariable(key: string, value: string) {
  // Format value to escape special characters, especially for keys like private keys
  const formattedValue = value.replace(/"/g, '\\"'); // Escape double quotes
  const command = `setx ${key} "${formattedValue}" /M`; // `/M` makes it a system-wide variable

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error(
        `Error setting environment variable ${key}:`,
        error.message,
      );
      return;
    }
    if (stderr) {
      console.error(`Error setting environment variable ${key}:`, stderr);
      return;
    }
    console.log(`Successfully set environment variable ${key}.`);
  });
}
