import { ipcMain } from 'electron';
import { Exam } from '../models';
import sequelize from 'sequelize';
import { store } from '../store';

ipcMain.on('generate-backups', async function (event, query) {
  const storedbackupPercentage = store.get('backupPercentage');
  if (storedbackupPercentage) {
    //delete all backups rows and continue logic
  }
  try {
    const data = await Exam.findAll({
      attributes: [
        'id',
        'startDate',
        'endDate',
        [sequelize.fn('COUNT', sequelize.col('id')), 'examCount'], // Count the number of exams in each group
      ],
      group: 'startDate',

      //   raw: true,
      nest: true,
      order: [['startDate', 'ASC']],
    });
    store.set('backupPercentage', query.backupPercentage);
    event.sender.send('generated-backups', {
      data: JSON.parse(JSON.stringify(data, null, 2)),
    });
  } catch (error) {
    event.sender.send('generated-backups', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('fetch-possible-exams', async function (event, query) {
  try {
    const exams = await Exam.findAll({
      attributes: [
        [sequelize.literal('DATE(startDate)'), 'startDate'], // Group by startDate
        'id',
        'startDate',
        'endDate',
        'duration',
        'levelSubjectId',
        'classId',
        'groupId',
        'observerId',
      ],
      raw: true, // Return raw data instead of Sequelize instances
      order: [[sequelize.literal('DATE(startDate)'), 'ASC']], // Optionally, order the results by startDate
    });

    // Grouping exams by startDate
    const groupedExams = exams.reduce((acc: any, exam) => {
      const startDate = exam.startDate;
      if (!acc[startDate]) {
        acc[startDate] = [];
      }
      acc[startDate].push(exam);
      return acc;
    }, {});

    console.log(groupedExams);
    return groupedExams;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
});
