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
