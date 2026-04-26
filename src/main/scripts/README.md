# Test Data Seeding Scripts

This directory contains scripts to generate and seed test data for development and testing purposes.

## Scripts

### 1. seedTestData.ts - Seed Professors and Classrooms

Generates random test data for professors and classrooms using Sequelize.

#### Usage

```bash
# Seed with default values (10 professors, 5 classrooms)
npx ts-node src/main/scripts/seedTestData.ts

# Seed with custom values
npx ts-node src/main/scripts/seedTestData.ts 20 8
# Arguments:
# - First argument (20): Number of professors to create
# - Second argument (8): Number of classrooms to create
```

#### Features

- Generates random Arabic professor names
- Randomly assigns specialties from available subjects in data.json
- Generates random recruitment dates
- Creates classrooms with random sizes (20-60 seats)
- Uses Sequelize for database operations

#### Output Example

```
Available Subject IDs: [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ]
Database connection established.

Seeding 10 professors...
✓ Created 10 professors

Seeding 5 classrooms...
✓ Created 5 classrooms

✓ Data seeding completed successfully!
```

---

### 2. generateTestCalendar.ts - Generate Calendar Events

Generates a calendar based on active levels and their subjects, respecting the exam date range.

#### Usage

```bash
npx ts-node src/main/scripts/generateTestCalendar.ts
```

#### Requirements

Before running this script, ensure:

1. At least one level is marked as `active: true` in the database
2. An `exams-range` is set in the electron store (e.g., from the app UI)

#### Features

- Reads active levels from the database
- Generates calendar events for LevelSubject combinations
- Avoids scheduling exams on weekends (Friday/Saturday)
- Prevents time overlaps between exams on the same day
- Randomly assigns colors from a predefined palette
- Generates random exam durations (1-2 hours)
- Respects the exam date range from the store

#### Calendar Event Structure

Each generated event follows this structure:

```json
{
  "allDay": false,
  "title": "رياضيات\n ‎ ث ‎1",
  "start": "2026-04-21T08:00:00.000Z",
  "end": "2026-04-21T09:30:00.000Z",
  "backgroundColor": "#6A1B9A",
  "extendedProps": {
    "LevelSubjectId": 49,
    "levelId": 4
  }
}
```

#### Output Example

```
Database connection established.
Generating calendar for range: 2026-04-21 to 2026-04-24
Found 5 active levels
Found 15 level-subject combinations
Generated 18 calendar events

✓ Calendar generated and saved to store successfully!
✓ Total events: 18
```

---

## Prerequisites

### Database Setup

1. Ensure your database is initialized with the Sequelize models
2. Have at least one active level in the database

### Store Setup

For calendar generation, set the exam range in the store:

```typescript
store.set('exams-range', [
  '2026-04-20T23:00:00.000Z',
  '2026-04-24T23:00:00.000Z',
]);
```

### Data Dependencies

- **data.json** must be present with subject definitions
- Sequelize models must be properly initialized

---

## Typical Workflow

```bash
# 1. Seed test professors and classrooms
npx ts-node src/main/scripts/seedTestData.ts 15 6

# 2. Set exam range in the app (via UI)
# Then run the calendar generation script

# 3. Generate test calendar
npx ts-node src/main/scripts/generateTestCalendar.ts
```

---

## Notes

- These scripts are designed for **development and testing only**
- They will create real database records; use caution in production
- The scripts use the same database connection as the main application
- Calendar generation is idempotent; running it again will overwrite previous calendar data
- Professor specialties are randomly assigned but will always be valid subject IDs from data.json

---

## Troubleshooting

### "No exams-range found in store"

- Make sure to set the exam range in the app UI before running the calendar script
- The exam range must be in ISO format: `['YYYY-MM-DDTHH:mm:ss.SSSZ', 'YYYY-MM-DDTHH:mm:ss.SSSZ']`

### "No active levels found"

- Mark at least one level as active in the database
- Active levels are used to generate calendar events

### Database Connection Error

- Ensure the database is running and properly configured
- Check your database connection settings in `db.ts`

---

## Modifying Scripts

### Add More Arabic Names

Edit the arrays in `seedTestData.ts`:

```typescript
const arabicFirstNames = [
  /* Add names here */
];
const arabicLastNames = [
  /* Add names here */
];
```

### Adjust Calendar Color Palette

Modify the `colorPalette` array in `generateTestCalendar.ts`:

```typescript
const colorPalette = [
  '#6A1B9A', // Add or change colors here
  '#00838F',
  // ...
];
```

### Change Calendar Generation Logic

Modify the calendar generation loop in `generateTestCalendar.ts` to customize:

- Exam distribution across days
- Duration ranges
- Time slot preferences
