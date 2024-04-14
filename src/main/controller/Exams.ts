import { dialog, ipcMain, MessageBoxOptions } from 'electron';
import { store } from '../store';
import { Backup, Class, ClassModel, Exam, GroupModel } from '../models';
import dayjs from 'dayjs';
import { mainWindow } from '../main';
import { Op } from 'sequelize';
ipcMain.on('generate-exams', async function (event, query) {
  try {
    // inform the user that all programming will be lost
    const assignedExams: any = await Exam.count({
      //@ts-ignore
      where: {
        observerId: {
          [Op.not]: null,
        },
      },
    });
    const assignedBackups: any = await Backup.count({
      //@ts-ignore
      where: {
        //@ts-ignore
        profId: {
          [Op.not]: null,
        },
      },
    });
    const options: MessageBoxOptions = {
      type: 'warning',
      buttons: ['موافق', 'رجوع'],
      defaultId: 0,
      title: '!إحذر',
      message: 'إذا غيرت الرزنامة الآن ستفقد برمجة حصص المراقبة ',
    };
    if (assignedBackups || assignedExams) {
      dialog.showMessageBox(mainWindow!, options).then(async (response) => {
        if (response.response === 0) {
          await generateExams(query.calendar, query.trimester);
          event.sender.send('generated-exams', {});
        } else {
          // User clicked No or closed the dialog
          return;
        }
      });
    } else {
      await generateExams(query.calendar, query.trimester);
      event.sender.send('generated-exams', {});
    }
  } catch (error) {
    console.log('errr', error);
    event.sender.send('generated-exams', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('fetch-calendar', async function (event) {
  try {
    const calendar = store.get('calendar');
    const trimester = store.get('trimester');

    event.sender.send('fetched-calendar', {
      calendar,
      trimester,
    });
  } catch (error) {
    event.sender.send('fetched-calendar', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('reset-calendar', async function (event) {
  try {
    store.delete('calendar');
    Exam.destroy({
      where: {},
    });
    Backup.destroy({
      where: {},
    });
    event.sender.send('removed-calendar', {});
  } catch (error) {
    event.sender.send('removed-calendar', {
      error: 'لقد حدث خطأ !',
    });
  }
});
export const generateExams = async (calendar: any, trimester: number) => {
  try {
    store.set('calendar', calendar);
    store.set('trimester', trimester);
    store.delete('backupPercentage');
    await Exam.destroy({ where: {} });
    await Backup.destroy({ where: {} });

    let exams: any = [];

    await Promise.all(
      calendar.map(async (examToPlan: any) => {
        const levelSubjectId = examToPlan.extendedProps.LevelSubjectId;
        const classes = await Class.findAll({
          nest: true,
          where: {
            LevelId: examToPlan.extendedProps.levelId,
          },
          include: [
            {
              association: 'groups',
            },
          ],
        });

        await Promise.all(
          classes.map((cls) => {
            const classData: ClassModel & { groups: GroupModel[] } =
              cls.toJSON();

            if (!classData.divided)
              exams.push({
                levelSubjectId,
                startDate: examToPlan.start,
                endDate: examToPlan.end,
                duration: dayjs(examToPlan.end).diff(
                  dayjs(examToPlan.start),
                  'minutes',
                ),
                classId: classData.id,
              });
            else
              classData.groups.forEach((group) =>
                exams.push({
                  levelSubjectId,
                  startDate: examToPlan.start,
                  endDate: examToPlan.end,
                  duration: dayjs(examToPlan.end).diff(
                    dayjs(examToPlan.start),
                    'minutes',
                  ),
                  classId: classData.id,
                  groupId: group.id,
                }),
              );
          }),
        );
      }),
    );

    const created = await Exam.bulkCreate(exams);
  } catch (error) {
    console.log('err', error);
    throw new Error('لقد حدث خطأ !');
  }
};
