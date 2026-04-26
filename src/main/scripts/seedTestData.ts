import path from 'path';
import { initializeSequelizeForScripts } from './dbHelper';
import sequelize_fixtures from 'sequelize-fixtures';

// Initialize sequelize for script context BEFORE importing models
const sequelize = initializeSequelizeForScripts();

import { Prof } from '../models/Prof';
import { Classroom } from '../models/Classroom';
import { LevelSubject } from '../models/LevelSubject';
// Import all models to ensure they're registered with Sequelize
import '../models/index';

// Path to data.json
const dataJsonPath = path.join(__dirname, '../../..', 'assets', 'data.json');

// Get command line arguments
const args = process.argv.slice(2);
const profsCount = parseInt(args[0]) || 10; // Default: 10 profs
const classroomsCount = parseInt(args[1]) || 5; // Default: 5 classrooms

const arabicFirstNames = [
  'محمد',
  'فاطمة',
  'علي',
  'أحمد',
  'سارة',
  'خديجة',
  'إبراهيم',
  'زينب',
  'عمر',
  'ليلى',
  'حسن',
  'مريم',
  'يوسف',
  'نور',
  'سليم',
  'هناء',
  'ياسر',
  'لميس',
  'كامل',
  'دليلة',
];

const arabicLastNames = [
  'الأحمر',
  'الأزرق',
  'السلام',
  'الفكر',
  'النور',
  'القمة',
  'الطريق',
  'الحياة',
  'العلم',
  'المعرفة',
  'الذكاء',
  'الشرف',
  'الجمال',
  'القوة',
  'الأمل',
  'السلام',
  'النصر',
  'السعادة',
  'الحرية',
  'الأمان',
];

const generateRandomDate = () => {
  const start = new Date(2020, 0, 1);
  const end = new Date();
  const randomDate = new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime()),
  );
  return randomDate.toISOString();
};

const seedData = async () => {
  try {
    const { getDbPathForContext } = require('./dbHelper');
    console.log('Database path:', getDbPathForContext());
    
    await sequelize.authenticate();
    console.log('Database connection established.');

    await sequelize.sync();
    console.log('Database tables created/synced.');

    // Load initial data from data.json (Subjects, Levels, LevelSubjects, etc.)
    await sequelize_fixtures.loadFile(dataJsonPath, sequelize.models);
    console.log('Initial data loaded from data.json');

    // Fetch all distinct subjectIds from LevelSubject
    const levelSubjects = await LevelSubject.findAll({
      attributes: ['subjectId'],
      group: ['subjectId'],
    });
    const subjectIds = levelSubjects.map((ls: any) => ls.subjectId).filter((id: any) => id != null);
    console.log('Available Subject IDs from LevelSubject:', subjectIds);

    if (subjectIds.length === 0) {
      console.error('Error: No subject IDs found in LevelSubject table. Please seed the database first.');
      process.exit(1);
    }

    // Seed Profs
    console.log(`\nSeeding ${profsCount} professors...`);
    const profsData = Array.from({ length: profsCount }, () => {
      const firstName =
        arabicFirstNames[Math.floor(Math.random() * arabicFirstNames.length)];
      const lastName =
        arabicLastNames[Math.floor(Math.random() * arabicLastNames.length)];
      return {
        name: `${firstName} ${lastName}`,
        specialityId: subjectIds[Math.floor(Math.random() * subjectIds.length)],
        recruitmentDate: generateRandomDate(),
        observation: `Test professor ${Math.random()}`,
      };
    });

    const createdProfs = await Prof.bulkCreate(profsData);
    console.log(`✓ Created ${createdProfs.length} professors`);

    // Seed Classrooms
    console.log(`\nSeeding ${classroomsCount} classrooms...`);
    const classroomsData = Array.from({ length: classroomsCount }, (_, i) => ({
      name: `القاعة ${i + 1}`,
      size: Math.floor(Math.random() * 40) + 20, // 20-60 seats
    }));

    const createdClassrooms = await Classroom.bulkCreate(classroomsData);
    console.log(`✓ Created ${createdClassrooms.length} classrooms`);

    console.log('\n✓ Data seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
