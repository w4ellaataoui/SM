import { MessageBoxOptions, dialog, ipcMain } from 'electron';
import { Backup, BackupModel, Exam } from '../models';
import sequelize from 'sequelize';
import { store } from '../store';
import { mainWindow } from '../main';
import dayjs from 'dayjs';

ipcMain.on('generate-backups', async function (event, query) {
  const storedbackupPercentage = store.get('backupPercentage');
  let backupsToCreate: any[] = [];
  if (storedbackupPercentage) {
    await Backup.destroy({ where: {} });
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
      nest: true,
      order: [['startDate', 'ASC']],
    });
    store.set('backupPercentage', query.backupPercentage);
    data.forEach((sessionGroup: any) => {
      backupsToCreate.push(
        ...Array(
          Math.floor(
            (sessionGroup.toJSON().examCount * query.backupPercentage) / 100,
          ),
        ).fill({
          startDate: sessionGroup.startDate,
          endDate: sessionGroup.endDate,
        }),

        //show confirm dialog from ipc (from backend) if possible else from front
        //and display the total session => total backup to be created for that session
      );
    });
    const options: MessageBoxOptions = {
      type: 'question',
      buttons: ['موافق', 'رجوع'],
      defaultId: 0,
      title: 'تأكيد',
      message: 'التثبت من البيانات',
      detail: `الرجاء التثبت من عدد حصص المراقبة التي سيتم اضافتها:\n
          ${data
            .map(
              (
                sessionGroup: any,
              ) => `${dayjs(sessionGroup.startDate).format('يوم MM/DD الساعة: hh:mm')} : ${sessionGroup.toJSON().examCount} حصص \u2190 حصص الاحتياط : ${Math.floor((sessionGroup.toJSON().examCount * query.backupPercentage) / 100)}     
      
          `,
            )
            .join('')}
      `,
    };

    dialog.showMessageBox(mainWindow!, options).then(async (response) => {
      if (response.response === 0) {
        const created = await Backup.bulkCreate(backupsToCreate);
        event.sender.send('generated-backups', {
          status: true,
        });
      } else {
        // User clicked No or closed the dialog
        return;
      }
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
