import path from 'path';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { initializeSequelizeForScripts } from './dbHelper';
import { initializeStoreForScripts } from './storeHelper';

// Initialize sequelize for script context BEFORE importing models
const sequelize = initializeSequelizeForScripts();

// Initialize store for script context BEFORE importing modules that use it
const store = initializeStoreForScripts();

import { Level } from '../models/Level';
import { Subject } from '../models/Subject';
import { LevelSubject } from '../models/LevelSubject';

dayjs.extend(utc);

// Define color palette for calendar
const colorPalette = [
  '#6A1B9A', // Purple
  '#00838F', // Teal
  '#1565C0', // Blue
  '#6F00FF', // Deep Purple
  '#0097A7', // Cyan
  '#00695C', // Teal Dark
  '#004687', // Blue Dark
  '#311B92', // Purple Dark
  '#01579B', // Blue Darker
];

interface CalendarEvent {
  allDay: boolean;
  title: string;
  start: string;
  end: string;
  backgroundColor: string;
  extendedProps: {
    LevelSubjectId: number;
    levelId: number;
  };
}

const generateCalendar = async () => {
  try {
    const { getStorePathForContext } = require('./storeHelper');
    console.log('Store path:', getStorePathForContext());
    
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Get exams range from store
    const examsRange = store.get('exams-range') as string[];
    if (!examsRange || examsRange.length !== 2) {
      console.error(
        'No exams-range found in store. Please set exams-range first.',
      );
      process.exit(1);
    }

    const rangeStart = dayjs(examsRange[0]);
    const rangeEnd = dayjs(examsRange[1]);

    console.log(
      `Generating calendar for range: ${rangeStart.format('YYYY-MM-DD')} to ${rangeEnd.format('YYYY-MM-DD')}`,
    );

    // Get all active levels
    const activeLevels = (await Level.findAll({
      where: { active: true },
      attributes: ['id', 'name', 'abbrev'],
    })) as any[];

    if (!activeLevels.length) {
      console.warn('No active levels found.');
      process.exit(0);
    }

    console.log(`Found ${activeLevels.length} active levels`);

    // Get all LevelSubjects for active levels
    const levelSubjects = (await LevelSubject.findAll({
      where: {
        levelId: activeLevels.map((level: any) => level.dataValues.id),
      },
      include: [
        {
          model: Subject,
          attributes: ['id', 'name'],
        },
        {
          model: Level,
          attributes: ['id', 'name', 'abbrev'],
        },
      ],
      attributes: ['id', 'levelId', 'subjectId'],
    })) as any[];

    if (!levelSubjects.length) {
      console.warn('No level subjects found for active levels.');
      process.exit(0);
    }

    console.log(`Found ${levelSubjects.length} level-subject combinations`);

    const calendarEvents: CalendarEvent[] = [];
    let currentDate = rangeStart;
    let eventIndex = 0;

    // Generate calendar events
    while (currentDate.isBefore(rangeEnd) || currentDate.isSame(rangeEnd)) {
      // Skip weekends (Friday and Saturday)
      const dayOfWeek = currentDate.day();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        // For each active level, create 1-3 exams on this day
        const examsPerDay =10; // 1-3 exams

        for (let i = 0; i < Math.min(examsPerDay, activeLevels.length); i++) {
          const levelSubject =
            levelSubjects[(eventIndex + i) % levelSubjects.length];
          const level = activeLevels[i % activeLevels.length];
          const levelSubjectData = (levelSubject as any).toJSON();
          const subjectName = levelSubjectData.Subject?.name || 'Unknown'; 
          const levelAbbrev = level.dataValues.abbrev;

          // Generate random start time between 08:00 and 16:00
          const startHour = Math.floor(Math.random() * 9) + 8; // 8-16
          const startMinute = Math.random() > 0.5 ? 0 : 15;
          const duration = Math.floor(Math.random() * 2) + 1; // 1-2 hours

          const startTime = currentDate
            .set('hour', startHour)
            .set('minute', startMinute)
            .set('second', 0);
          const endTime = startTime.add(duration, 'hour');

          // Skip if time overlaps with events on the same day
          const hasOverlap = calendarEvents.some((event) => {
            const existingStart = dayjs(event.start);
            const existingEnd = dayjs(event.end);
            // Only check overlap with events on the same day
            if (!existingStart.isSame(currentDate, 'day')) {
              return false;
            }
            return !(
              endTime.isBefore(existingStart) || startTime.isAfter(existingEnd)
            );
          });

          if (!hasOverlap) {
            const color = colorPalette[eventIndex % colorPalette.length];

            calendarEvents.push({
              allDay: false,
              title: `${subjectName}\n ‎ ${levelAbbrev} `,
              start: startTime.toISOString(),
              end: endTime.toISOString(),
              backgroundColor: color,
              extendedProps: {
                LevelSubjectId: levelSubjectData.id,
                levelId: level.dataValues.id,
              },
            });

            eventIndex++;
          }
        }
      }

      currentDate = currentDate.add(1, 'day');
    }

    console.log(`Generated ${calendarEvents.length} calendar events`);

    // Save to store
    const trimester = store.get('trimester') || 'الثلاثي الأول';
    store.set('calendar', calendarEvents);
    store.set('trimester', trimester);

    console.log('\n✓ Calendar generated and saved to store successfully!');
    console.log(`✓ Total events: ${calendarEvents.length}`);

    process.exit(0);
  } catch (error) {
    console.error('Error generating calendar:', error);
    process.exit(1);
  }
};

generateCalendar();
