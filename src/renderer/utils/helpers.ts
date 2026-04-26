import dayjs from 'dayjs';
import { Class } from './types';

export function arraysHaveSameValues(arr1: Array<any>, arr2: Array<any>) {
  const set1 = new Set(arr1);
  const set2 = new Set(arr2);
  return set1.size === set2.size && [...set1].every((value) => set2.has(value));
}
type DebouncedFunction<T extends (...args: any[]) => void> = (
  ...args: Parameters<T>
) => void;

export function debounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number,
): DebouncedFunction<T> {
  let timeoutId: NodeJS.Timeout;

  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    clearTimeout(timeoutId);

    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

export const reversedSort = (first: Class, second: Class) => {
  const reversedFirst = first.name.split('').reverse().join('');
  const reversedSecond = second.name.split('').reverse().join('');
  return reversedFirst.localeCompare(reversedSecond);
};

export function calculateSumOfDurations(
  events: {
    startDate: string;
    endDate: string;
  }[],
) {
  let totalDuration: number = 0;

  events.forEach((event) => {
    const startDate = dayjs(event.startDate);
    const endDate = dayjs(event.endDate);
    const duration = endDate.diff(startDate, 'hour', true); // Calculate duration in hours
    totalDuration += duration;
  });

  return totalDuration;
}

export function doesArraysHaveSameObjects(array1: [], array2: []) {
  if (!array1 || !array2) return false;
  // Check if arrays have different lengths
  if (array1.length !== array2.length) {
    return false;
  }

  // Sort both arrays by stringifying their elements
  const sortedArray1 = array1.map((obj) => JSON.stringify(obj)).sort();
  const sortedArray2 = array2.map((obj) => JSON.stringify(obj)).sort();

  // Check if both sorted arrays are equal
  for (let i = 0; i < sortedArray1.length; i++) {
    if (sortedArray1[i] !== sortedArray2[i]) {
      return false;
    }
  }

  return true;
}
export function customRTLCompareLevels(a: any, b: any) {
  const reversedA = a.level.split('').reverse().join('');
  const reversedB = b.level.split('').reverse().join('');
  if (reversedA < reversedB) return -1;
  if (reversedA > reversedB) return 1;
  return 0;
}
export const rtl = (text: string) => text.split(' ').reverse().join('  ');

export const formatClassName = (name: string) => {
  const classNameArray = name.split('\u200E');

  return classNameArray[0] + classNameArray[1] + ' ' + classNameArray[2];
};

export const uuid = () => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};
